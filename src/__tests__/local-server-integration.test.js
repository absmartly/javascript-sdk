import http from "http";
import SDK from "../sdk";

// Hermetic integration test: spins up a real local HTTP server on an ephemeral
// port, points the SDK's client endpoint at it, and drives the PUBLIC SDK API so
// the REAL HTTP client performs a GET /context (createContext -> ready) and a
// PUT /context (treatment + track -> publish). Asserts the wire contract.
describe("Local server integration (real HTTP)", () => {
	let server;
	let baseUrl;
	const requests = [];
	const putStatuses = [];
	let contextResponse = { experiments: [] };

	beforeAll((done) => {
		server = http.createServer((req, res) => {
			const chunks = [];
			req.on("data", (c) => chunks.push(c));
			req.on("end", () => {
				const bodyStr = Buffer.concat(chunks).toString("utf8");
				const record = {
					method: req.method,
					url: req.url,
					headers: req.headers,
					raw: bodyStr,
					body: bodyStr.length > 0 ? JSON.parse(bodyStr) : undefined,
				};
				requests.push(record);

				res.setHeader("Content-Type", "application/json");
				if (req.method === "GET") {
					res.statusCode = 200;
					res.end(JSON.stringify(contextResponse));
				} else if (req.method === "PUT") {
					res.statusCode = putStatuses.shift() || 200;
					res.end(res.statusCode === 205 ? undefined : String(res.statusCode));
				} else {
					res.statusCode = 405;
					res.end("{}");
				}
			});
		});

		server.listen(0, "127.0.0.1", () => {
			const { port } = server.address();
			baseUrl = `http://127.0.0.1:${port}`;
			done();
		});
	});

	beforeEach(() => {
		requests.length = 0;
		putStatuses.length = 0;
		contextResponse = { experiments: [] };
	});

	afterAll((done) => {
		server.close(done);
		server.closeIdleConnections?.();
	});

	it("performs a real GET /context and PUT /context against a local server", async () => {
		const sdk = new SDK({
			endpoint: baseUrl,
			apiKey: "test-api-key",
			application: "www",
			environment: "development",
		});

		const context = sdk.createContext(
			{
				units: {
					session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec",
					user_id: "123456789",
				},
			},
			{ publishDelay: -1, refreshPeriod: 0 }
		);

		await context.ready();

		// --- assert the GET /context ---
		const getReq = requests.find((r) => r.method === "GET");
		expect(getReq).toBeDefined();
		const getUrl = new URL(getReq.url, baseUrl);
		expect(getUrl.pathname).toBe("/context");
		expect(getUrl.searchParams.get("application")).toBe("www");
		expect(getUrl.searchParams.get("environment")).toBe("development");
		// JS sends the full auth header set on GET too (per wire contract).
		expect(getReq.headers["x-api-key"]).toBe("test-api-key");

		// --- drive an exposure + a goal, then publish ---
		context.treatment("not_found_experiment");
		context.track("payment", { value: 99 });

		await context.publish();

		const putReq = requests.find((r) => r.method === "PUT");
		expect(putReq).toBeDefined();
		const putUrl = new URL(putReq.url, baseUrl);
		expect(putUrl.pathname).toBe("/context");
		expect(putUrl.search).toBe("");

		// --- headers ---
		expect(putReq.headers["x-api-key"]).toBe("test-api-key");
		expect(putReq.headers["x-application"]).toBe("www");
		expect(putReq.headers["x-environment"]).toBe("development");
		expect(putReq.headers["x-application-version"]).toBe("0");
		expect(putReq.headers["x-agent"]).toBeDefined();
		expect(putReq.headers["x-agent"].length).toBeGreaterThan(0);
		expect(putReq.headers["content-type"]).toMatch(/application\/json/);

		// --- body ---
		const body = putReq.body;
		expect(body.hashed).toBe(true);
		expect(Array.isArray(body.units)).toBe(true);
		expect(body.units.length).toBeGreaterThan(0);
		expect(body.units[0]).toHaveProperty("type");
		expect(body.units[0]).toHaveProperty("uid");
		expect(typeof body.publishedAt).toBe("number");
		expect(Array.isArray(body.goals)).toBe(true);
		expect(body.goals.length).toBeGreaterThan(0);
		expect(body.goals[0].name).toBe("payment");
		expect(Array.isArray(body.exposures)).toBe(true);
		expect(body.exposures.length).toBeGreaterThan(0);
	});

	async function publishSplit(order, failSecond = false) {
		const accepted = [];
		const cart = { items: [{ quantity: 2 }] };
		const price = jest.fn(() => 10);
		const sdk = new SDK({
			endpoint: baseUrl,
			apiKey: "test-api-key",
			application: "www",
			environment: "development",
			retries: 0,
			eventLogger(_, eventName, data) {
				if (eventName !== "publish") return;
				const goal = data.goals[0];
				accepted.push([
					goal.name,
					data.units[0].uid,
					data.attributes[0].value.region,
					goal.properties.cart.items[0].quantity,
				]);
				if (accepted.length === 1) {
					data.units[0].uid = "redacted";
					data.attributes[0].value.region = "redacted";
					goal.properties.cart.items[0].quantity = 0;
				}
			},
		});
		const context = sdk.createContextWith({ units: { user: "123" } }, { experiments: [] }, { publishDelay: -1 });
		await context.ready();
		context.attribute("account", { region: "west", order });
		for (const goalName of ["first", "second"]) context.track(goalName, { order, cart, price: { toJSON: price } });
		putStatuses.push(413, 205, ...(failSecond ? [401, 205] : [205]));
		if (failSecond) {
			await expect(context.publish()).rejects.toThrow("401");
			expect(context.pending()).toBe(1);
		} else {
			await context.publish();
		}
		await context.finalize();
		expect(context.pending()).toBe(0);
		expect(context.isFinalized()).toBe(true);
		expect(price).toHaveBeenCalledTimes(failSecond ? 3 : 2);
		expect(requests.map(({ method, url, body }) => [method, url, body.goals.map((g) => g.name)])).toEqual([
			["PUT", "/context", ["first", "second"]],
			["PUT", "/context", ["first"]],
			["PUT", "/context", ["second"]],
			...(failSecond ? [["PUT", "/context", ["second"]]] : []),
		]);
		const original = requests[0].body;
		expect(original.units[0].uid).not.toBe("redacted");
		expect(original.attributes[0].value.region).toBe("west");
		for (const { body } of requests.slice(1)) {
			expect([body.units, body.attributes, body.hashed, body.goals[0].properties.cart.items[0].quantity]).toEqual(
				[original.units, original.attributes, true, 2]
			);
		}
		expect(accepted).toEqual([
			["first", original.units[0].uid, "west", 2],
			["second", original.units[0].uid, "west", 2],
		]);
		expect(context.getAttribute("account").region).toBe("west");
		expect(cart.items[0].quantity).toBe(2);
	}

	it("splits a real 413 and isolates both accepted PUTs and notifications from logger redaction", async () => {
		await publishSplit(123);
	});

	it.each([false, true])(
		"preserves exact wire numbers and nested values through redaction (retry %s)",
		async (retry) => {
			await publishSplit(JSON.rawJSON("9007199254740993"), retry);
			for (const { body, raw } of requests) {
				expect(raw.split('"order":9007199254740993').length - 1).toBe(body.goals.length + 1);
			}
		}
	);

	it.each([
		["not set", {}, []],
		["true", { includeSystemAttributes: true }, ["sdk_name", "sdk_version"]],
	])(
		"matches an environment audience without publishing application, environment or app_version (includeSystemAttributes %s)",
		async (_, extraOptions, systemNames) => {
			contextResponse = {
				experiments: [
					{
						id: 1,
						name: "exp_environment",
						iteration: 1,
						unitType: "session_id",
						seedHi: 3603515,
						seedLo: 233373850,
						split: [0.5, 0.5],
						trafficSeedHi: 449867249,
						trafficSeedLo: 455443629,
						trafficSplit: [0.0, 1.0],
						fullOnVariant: 1,
						applications: [{ name: "www" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audienceStrict: true,
						audience: JSON.stringify({
							filter: [
								{ eq: [{ var: "environment" }, { value: "development" }] },
								{ eq: [{ var: "application" }, { value: "www" }] },
							],
						}),
					},
				],
			};
			const sdk = new SDK({
				endpoint: baseUrl,
				apiKey: "test-api-key",
				application: { name: "www", version: 1000003 },
				environment: "development",
			});

			const context = sdk.createContext(
				{ units: { session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec" } },
				{ publishDelay: -1, refreshPeriod: 0, ...extraOptions }
			);
			await context.ready();

			context.attribute("user_type", "vip");
			expect(context.treatment("exp_environment")).toBe(1);
			await context.publish();

			const putReq = requests.find((r) => r.method === "PUT");
			expect(putReq.body.exposures).toEqual([
				expect.objectContaining({ name: "exp_environment", variant: 1, audienceMismatch: false }),
			]);
			expect(putReq.body.attributes.map((a) => a.name)).toEqual([...systemNames, "user_type"]);
		}
	);
});
