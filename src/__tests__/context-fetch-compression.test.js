import http from "http";
import zlib from "zlib";

// Hermetic: a real local HTTP server (plain http, like the cross-SDK context
// server) that negotiates the GET /context body encoding from the SDK's own
// Accept-Encoding, preferring br > gzip > identity, and records what it served.
describe.each([
	["global fetch", false],
	["node-fetch fallback", true],
])("context fetch compression over plain http (Node, %s)", (_, hideGlobalFetch) => {
	let SDK;
	let decodesBrotli;
	let globalFetch;
	// Installed after the SDK loaded without a global fetch: the fallback must never call it.
	const sentinelFetch = jest.fn(() => Promise.reject(new Error("the node-fetch fallback used the global fetch")));
	// Spells the Content-Encoding label the server sends (the coding itself is unchanged).
	let label = (coding) => coding;
	let server;
	let baseUrl;
	const fetches = [];
	let contextResponse;
	let allowed;

	const experiment = (fullOnVariant) => ({
		id: 1,
		name: "exp_test_ab",
		iteration: 1,
		unitType: "session_id",
		seedHi: 3603515,
		seedLo: 233373850,
		split: [0.5, 0.5],
		trafficSeedHi: 449867249,
		trafficSeedLo: 455443629,
		trafficSplit: [0, 1],
		fullOnVariant,
		applications: [{ name: "website" }],
		variants: [
			{ name: "A", config: null },
			{ name: "B", config: null },
		],
		audience: "",
		audienceStrict: false,
	});

	const advertised = (header, coding) =>
		(header || "")
			.split(",")
			.map((part) => part.split(";").map((p) => p.trim()))
			.some(
				([listed, ...params]) => listed.toLowerCase() === coding && !params.some((p) => /^q=0(\.0*)?$/.test(p))
			);

	beforeAll((done) => {
		globalFetch = global.fetch;
		if (hideGlobalFetch) delete global.fetch;
		jest.isolateModules(() => {
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			SDK = require("../sdk").default;
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			decodesBrotli = require("../fetch").decodesBrotli;
		});
		if (hideGlobalFetch) global.fetch = sentinelFetch;
		server = http.createServer((req, res) => {
			req.resume();
			req.on("end", () => {
				res.setHeader("Content-Type", "application/json");
				if (req.method !== "GET") {
					res.end("{}");
					return;
				}
				const accept = req.headers["accept-encoding"];
				const served = allowed.find((coding) => coding === "identity" || advertised(accept, coding));
				let body = Buffer.from(JSON.stringify(contextResponse));
				if (served === "br") body = zlib.brotliCompressSync(body);
				if (served === "gzip") body = zlib.gzipSync(body);
				if (served !== "identity") res.setHeader("Content-Encoding", label(served));
				res.setHeader("Vary", "Accept-Encoding");
				fetches.push({ accept, served, userAgent: req.headers["user-agent"] });
				res.end(body);
			});
		});
		server.listen(0, "127.0.0.1", () => {
			baseUrl = `http://127.0.0.1:${server.address().port}`;
			done();
		});
	});

	beforeEach(() => {
		fetches.length = 0;
		label = (coding) => coding;
	});

	afterEach(() => {
		// Every request went through the fetch this lane names: node-fetch identifies itself, undici does not.
		for (const { userAgent } of fetches) {
			expect(String(userAgent).startsWith("node-fetch/")).toBe(hideGlobalFetch);
		}
		expect(sentinelFetch).not.toHaveBeenCalled();
	});

	afterAll((done) => {
		global.fetch = globalFetch;
		server.close(done);
		server.closeIdleConnections?.();
	});

	const createAndRefresh = async (requestOptions) => {
		const sdk = new SDK({ endpoint: baseUrl, apiKey: "k", application: "website", environment: "test" });
		contextResponse = { experiments: [experiment(0)] };
		const context = sdk.createContext(
			{ units: { session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec" } },
			{ publishDelay: -1, refreshPeriod: 0 },
			requestOptions
		);
		await context.ready();
		const created = context.peek("exp_test_ab");

		contextResponse = { experiments: [experiment(2)] };
		await context.refresh(requestOptions);
		return { context, created, refreshed: context.peek("exp_test_ab") };
	};

	it("advertises br on create and refresh and decodes the br bodies", async () => {
		allowed = ["br", "gzip", "identity"];
		const { context, created, refreshed } = await createAndRefresh();

		expect(context.isFailed()).toBe(false);
		expect(fetches.map((f) => f.served)).toEqual(["br", "br"]);
		expect(decodesBrotli).toBe(true);
		for (const { accept } of fetches) {
			expect(advertised(accept, "br")).toBe(true);
			expect(advertised(accept, "gzip")).toBe(true);
		}
		expect(created).toBe(1);
		expect(refreshed).toBe(2);
	});

	it("advertises br when create and refresh pass their own request options", async () => {
		allowed = ["br", "gzip", "identity"];
		const { context, created, refreshed } = await createAndRefresh({
			signal: new AbortController().signal,
			timeout: 5000,
		});

		expect(context.isFailed()).toBe(false);
		expect(fetches.map((f) => f.served)).toEqual(["br", "br"]);
		expect(created).toBe(1);
		expect(refreshed).toBe(2);
	});

	// Content-codings are case-insensitive (RFC 9110): a proxy may relabel `br` as `Br` or `gzip` as `GZIP`.
	it.each([
		["br", "Br"],
		["br", "BR"],
		["gzip", "GZIP"],
		["gzip", "Gzip"],
	])("decodes a %s body labelled %s on create and refresh", async (coding, spelled) => {
		allowed = [coding, "identity"];
		label = () => spelled;
		const { context, created, refreshed } = await createAndRefresh();

		expect(context.isFailed()).toBe(false);
		expect(fetches.map((f) => f.served)).toEqual([coding, coding]);
		expect(created).toBe(1);
		expect(refreshed).toBe(2);
	});

	it("advertises gzip on create and refresh and decodes the gzip bodies", async () => {
		allowed = ["gzip", "identity"];
		const { context, created, refreshed } = await createAndRefresh();

		expect(context.isFailed()).toBe(false);
		expect(fetches.map((f) => f.served)).toEqual(["gzip", "gzip"]);
		expect(created).toBe(1);
		expect(refreshed).toBe(2);
	});

	it("still loads a response without Content-Encoding", async () => {
		allowed = ["identity"];
		const { context, created, refreshed } = await createAndRefresh();

		expect(context.isFailed()).toBe(false);
		expect(fetches.map((f) => f.served)).toEqual(["identity", "identity"]);
		expect(created).toBe(1);
		expect(refreshed).toBe(2);
	});
});
