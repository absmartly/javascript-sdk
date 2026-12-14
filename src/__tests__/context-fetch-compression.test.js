import http from "http";
import zlib from "zlib";

// Hermetic: a real local HTTP server (plain http, like the cross-SDK context
// server) that negotiates the GET /context body encoding from the SDK's own
// Accept-Encoding, preferring br > gzip > identity, and records what it served.
// The global-fetch lane runs only where the SDK asks the host's own fetch for br; elsewhere (Node 16, 18.0 to
// 18.16, 19 to 20.0) it is skipped and the fallback lane still runs.
let hostFetchDecodesBrotli = false;
jest.isolateModules(() => {
	// eslint-disable-next-line @typescript-eslint/no-var-requires
	hostFetchDecodesBrotli = typeof global.fetch === "function" && require("../fetch").decodesBrotli;
});

// Anchors that skip to the Node versions whose own fetch reads any label case, so the lane cannot skip itself
// on them if the SDK ever stops recognising Node's fetch.
it("asks the host's own fetch for br on Node 18.17+, 20.1+ and 21+", () => {
	const [major, minor] = process.versions.node.split(".").map(Number);
	const capable = major >= 21 || (major === 20 && minor >= 1) || (major === 18 && minor >= 17);
	expect(hostFetchDecodesBrotli).toBe(typeof global.fetch === "function" && capable);
});

describe.each([
	["global fetch", false, hostFetchDecodesBrotli ? describe : describe.skip],
	["node-fetch fallback", true, describe],
])("context fetch compression over plain http (Node, %s)", (_, hideGlobalFetch, lane) =>
	lane("", () => {
		let SDK;
		let decodesBrotli;
		let globalFetch;
		// Installed after the SDK loaded without a global fetch: the fallback must never call it.
		const sentinelFetch = jest.fn(() => Promise.reject(new Error("the node-fetch fallback used the global fetch")));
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
					([listed, ...params]) =>
						listed.toLowerCase() === coding && !params.some((p) => /^q=0(\.0*)?$/.test(p))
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
	})
);

describe("node-fetch fallback: content-coding labels in any case", () => {
	let fallbackFetch;
	let server;
	let baseUrl;
	let reply;
	const globalFetch = global.fetch;

	beforeAll((done) => {
		delete global.fetch;
		jest.isolateModules(() => {
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			fallbackFetch = require("../fetch").default;
		});
		global.fetch = globalFetch;
		server = http.createServer((req, res) => {
			req.resume();
			req.on("end", () => reply(res));
		});
		server.listen(0, "127.0.0.1", () => {
			baseUrl = `http://127.0.0.1:${server.address().port}`;
			done();
		});
	});

	afterAll((done) => {
		server.close(done);
		server.closeIdleConnections?.();
	});

	const serve = (statusCode, headers, body) => {
		reply = (res) => {
			res.writeHead(statusCode, headers);
			res.end(body);
		};
		return fallbackFetch(`${baseUrl}/context`, {});
	};
	const json = Buffer.from('{"experiments":[]}');

	it.each([
		["Br", zlib.brotliCompressSync(json)],
		["BR", zlib.brotliCompressSync(json)],
		["GZIP", zlib.gzipSync(json)],
		["X-GZIP", zlib.gzipSync(json)],
		["Deflate", zlib.deflateSync(json)],
		["DEFLATE", zlib.deflateRawSync(json)],
	])("decodes a body labelled %j", async (label, body) => {
		const response = await serve(200, { "Content-Encoding": label }, body);
		expect(await response.json()).toEqual({ experiments: [] });
	});

	it("keeps the status, status text and headers of a decoded response", async () => {
		reply = (res) => {
			res.writeHead(400, "Unit Rejected", { "Content-Encoding": "GZIP", "X-Probe": "kept" });
			res.end(zlib.gzipSync("bad unit"));
		};
		const response = await fallbackFetch(`${baseUrl}/context`, {});
		expect(response.status).toBe(400);
		expect(response.url).toBe(`${baseUrl}/context`);
		expect(response.ok).toBe(false);
		expect(response.statusText).toBe("Unit Rejected");
		expect(response.headers.get("x-probe")).toBe("kept");
		expect(response.headers.get("content-encoding")).toBe("GZIP");
		expect(await response.text()).toBe("bad unit");
	});

	it("decodes a truncated gzip body as far as it goes, as node-fetch does for gzip", async () => {
		const whole = zlib.gzipSync(Buffer.from(`${"x".repeat(64)}tail`));
		const response = await serve(200, { "Content-Encoding": "GZIP" }, whole.subarray(0, whole.length - 8));
		expect(await response.text()).toBe(`${"x".repeat(64)}tail`);
	});

	it.each([204, 304])("leaves a body-less %d alone", async (statusCode) => {
		const brotliDecompress = jest.spyOn(zlib, "brotliDecompress");
		try {
			const response = await serve(statusCode, { "Content-Encoding": "Br" }, undefined);
			expect(response.status).toBe(statusCode);
			expect(await response.text()).toBe("");
			expect(brotliDecompress).not.toHaveBeenCalled();
		} finally {
			brotliDecompress.mockRestore();
		}
	});

	it("leaves a lowercase label to node-fetch, which already decoded it", async () => {
		const gunzip = jest.spyOn(zlib, "gunzip");
		try {
			const response = await serve(200, { "Content-Encoding": "gzip" }, zlib.gzipSync(json));
			expect(await response.json()).toEqual({ experiments: [] });
			expect(gunzip).not.toHaveBeenCalled();
		} finally {
			gunzip.mockRestore();
		}
	});

	it("passes a body that does not decode through with its status, as node-fetch does", async () => {
		const body = zlib.gzipSync("unauthorized");
		const response = await serve(401, { "Content-Encoding": "Br" }, body);
		expect(response.status).toBe(401);
		expect(await response.buffer()).toEqual(body);
	});

	it("keeps the text of a malformed GZIP-labelled error body", async () => {
		const response = await serve(401, { "Content-Encoding": "GZIP" }, Buffer.from("x"));
		expect(response.status).toBe(401);
		expect(await response.text()).toBe("x");
	});

	it("loads an empty gzip body labelled GZIP", async () => {
		const response = await serve(200, { "Content-Encoding": "GZIP" }, zlib.gzipSync(Buffer.alloc(0)));
		expect(await response.text()).toBe("");
	});

	// The reply has fully arrived when the SDK decodes it, so a cancel then no longer applies: like a lowercase label
	// decoded by node-fetch (and 1.14.1), it resolves, so an acknowledged publish clears its batch.
	it.each([
		["Br", "brotliDecompress", () => zlib.brotliCompressSync(json)],
		["GZIP", "gunzip", () => zlib.gzipSync(json)],
		["Deflate", "inflate", () => zlib.deflateSync(json)],
		["Deflate", "inflateRaw", () => zlib.deflateRawSync(json)],
	])("resolves a %s reply cancelled during %s, as 1.14.1 does", async (label, decoder, encode) => {
		const controller = new AbortController();
		const real = zlib[decoder];
		const spy = jest.spyOn(zlib, decoder).mockImplementation((input, ...rest) => {
			const callback = rest.pop();
			return real(input, ...rest, (...result) => {
				controller.abort();
				callback(...result);
			});
		});
		try {
			reply = (res) => {
				res.writeHead(200, { "Content-Encoding": label });
				res.end(encode());
			};
			const response = await fallbackFetch(`${baseUrl}/context`, { method: "PUT", signal: controller.signal });
			expect(controller.signal.aborted).toBe(true);
			expect(await response.json()).toEqual({ experiments: [] });
		} finally {
			spy.mockRestore();
		}
	});

	it("still rejects with node-fetch's AbortError when cancelled before a Br reply has arrived", async () => {
		const controller = new AbortController();
		reply = (res) => {
			res.writeHead(200, { "Content-Encoding": "Br" });
			res.write(zlib.brotliCompressSync(json).subarray(0, 4));
			setTimeout(() => controller.abort(), 50);
		};
		await expect(fallbackFetch(`${baseUrl}/context`, { signal: controller.signal })).rejects.toMatchObject({
			name: "AbortError",
			message: "The user aborted a request.",
		});
	});

	it.each(["HEAD", "head"])("does not try to decode a %s response, as node-fetch does not", async (method) => {
		reply = (res) => {
			res.writeHead(404, { "Content-Encoding": "Deflate" });
			res.end();
		};
		const inflateRaw = jest.spyOn(zlib, "inflateRaw");
		try {
			const response = await fallbackFetch(`${baseUrl}/context`, { method });
			expect(response.status).toBe(404);
			expect(await response.text()).toBe("");
			expect(inflateRaw).not.toHaveBeenCalled();
		} finally {
			inflateRaw.mockRestore();
		}
	});

	it("does decode a Deflate-labelled GET body (the zlib spy above can see it)", async () => {
		const inflateRaw = jest.spyOn(zlib, "inflateRaw");
		try {
			const response = await serve(200, { "Content-Encoding": "Deflate" }, zlib.deflateRawSync(json));
			expect(await response.json()).toEqual({ experiments: [] });
			expect(inflateRaw).toHaveBeenCalledTimes(1);
		} finally {
			inflateRaw.mockRestore();
		}
	});
});
