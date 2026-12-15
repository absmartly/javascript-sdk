import fs from "fs";
import http from "http";
import https from "https";
import path from "path";
import zlib from "zlib";

// The SDK adds no Accept-Encoding of its own: the fetch it uses chooses (owner decision 2026-12-15). Node's own fetch
// (undici) offers br only over https (https://github.com/nodejs/undici/issues/6395), and an application-provided
// fetch may not decode br. A real local server negotiates br > gzip > identity from what the request offers.
const tls = path.join(__dirname, "fixtures", "tls");
const tlsOptions = {
	key: fs.readFileSync(path.join(tls, "localhost-key.pem")),
	cert: fs.readFileSync(path.join(tls, "localhost-cert.pem")),
};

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

const offers = (header, coding) =>
	(header || "")
		.split(",")
		.map((part) => part.split(";").map((p) => p.trim()))
		.some(([listed, ...params]) => listed.toLowerCase() === coding && !params.some((p) => /^q=0(\.0*)?$/.test(p)));

const hasGlobalFetch = typeof global.fetch === "function";
const dispatcherKey = Symbol.for("undici.globalDispatcher.1");
// Node's own global object, where its fetch keeps the dispatcher (Jest's sandbox global is a different one).
// Node 18's fetch is an async function, so step from AsyncFunction.prototype to that realm's Function.prototype.
const nodeGlobal = () => {
	const proto = Object.getPrototypeOf(global.fetch);
	const functionPrototype = proto.constructor.name === "Function" ? proto : Object.getPrototypeOf(proto);
	return functionPrototype.constructor("return globalThis")();
};

describe.each([
	["Node's own fetch over https", "https", false, hasGlobalFetch ? describe : describe.skip],
	["Node's own fetch over http", "http", false, hasGlobalFetch ? describe : describe.skip],
	["node-fetch fallback over http", "http", true, describe],
])("context fetch compression (%s)", (_, scheme, hideGlobalFetch, lane) =>
	lane("", () => {
		let SDK;
		let globalFetch;
		let savedDispatcher;
		// Installed after the SDK loaded without a global fetch: the fallback must never call it.
		const sentinelFetch = jest.fn(() => Promise.reject(new Error("the node-fetch fallback used the global fetch")));
		let server;
		let baseUrl;
		const fetches = [];
		let contextResponse;

		beforeAll(async () => {
			globalFetch = global.fetch;
			if (scheme === "https") {
				// Node's own fetch keeps its dispatcher (an undici Agent) on a global symbol once it has run; this lane
				// swaps in one that trusts the fixture certificate, then restores it.
				await globalFetch("data:,");
				savedDispatcher = nodeGlobal()[dispatcherKey];
				// Node 18.0's fetch does not expose its dispatcher, so this lane cannot trust the fixture there.
				if (savedDispatcher) {
					nodeGlobal()[dispatcherKey] = new savedDispatcher.constructor({ connect: { ca: tlsOptions.cert } });
				}
			}
			if (hideGlobalFetch) delete global.fetch;
			jest.isolateModules(() => {
				// eslint-disable-next-line @typescript-eslint/no-var-requires
				SDK = require("../sdk").default;
			});
			if (hideGlobalFetch) global.fetch = sentinelFetch;
			const handler = (req, res) => {
				req.resume();
				req.on("end", () => {
					res.setHeader("Content-Type", "application/json");
					if (req.method !== "GET") {
						res.end("{}");
						return;
					}
					const accept = req.headers["accept-encoding"];
					const served = ["br", "gzip", "identity"].find((c) => c === "identity" || offers(accept, c));
					let body = Buffer.from(JSON.stringify(contextResponse));
					if (served === "br") body = zlib.brotliCompressSync(body);
					if (served === "gzip") body = zlib.gzipSync(body);
					if (served !== "identity") res.setHeader("Content-Encoding", served);
					res.setHeader("Vary", "Accept-Encoding");
					fetches.push({ accept, served, userAgent: req.headers["user-agent"] });
					res.end(body);
				});
			};
			server = scheme === "https" ? https.createServer(tlsOptions, handler) : http.createServer(handler);
			await new Promise((resolve) => {
				server.listen(0, "127.0.0.1", resolve);
			});
			baseUrl = `${scheme}://127.0.0.1:${server.address().port}`;
		});

		afterEach(() => {
			// Every request went through the fetch this lane names: node-fetch identifies itself, undici does not.
			for (const { userAgent } of fetches) {
				expect(String(userAgent).startsWith("node-fetch/")).toBe(hideGlobalFetch);
			}
			expect(sentinelFetch).not.toHaveBeenCalled();
			fetches.length = 0;
		});

		afterAll((done) => {
			global.fetch = globalFetch;
			if (savedDispatcher) nodeGlobal()[dispatcherKey] = savedDispatcher;
			server.close(done);
			server.closeIdleConnections?.();
		});

		it("loads the context on create and refresh with the coding the fetch itself offered", async () => {
			if (scheme === "https" && !savedDispatcher) {
				// Only Node 18.0 to 18.4 lack the dispatcher symbol; anywhere newer this lane must run.
				const [major, minor] = process.versions.node.split(".").map(Number);
				expect(major === 18 && minor < 5).toBe(true);
				return;
			}
			const sdk = new SDK({ endpoint: baseUrl, apiKey: "k", application: "website", environment: "test" });
			contextResponse = { experiments: [experiment(0)] };
			const context = sdk.createContext(
				{ units: { session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec" } },
				{ publishDelay: -1, refreshPeriod: 0 }
			);
			await context.ready();
			expect(context.isFailed()).toBe(false);
			expect(context.peek("exp_test_ab")).toBe(1);

			contextResponse = { experiments: [experiment(2)] };
			await context.refresh();
			expect(context.peek("exp_test_ab")).toBe(2);
			const sdkAccepts = fetches.map((f) => f.accept);

			// br over https from Node's own fetch; gzip over http, and from node-fetch (whose default is gzip,deflate).
			const expected = scheme === "https" && !hideGlobalFetch ? "br" : "gzip";
			expect(fetches.map((f) => f.served)).toEqual([expected, expected]);

			fetches.length = 0;
			let fetchItself = hideGlobalFetch ? undefined : globalFetch;
			if (!fetchItself) {
				jest.isolateModules(() => {
					// eslint-disable-next-line @typescript-eslint/no-var-requires
					fetchItself = require("node-fetch").default;
				});
			}
			await (await fetchItself(`${baseUrl}/context?application=website&environment=test`)).text();
			const [own] = fetches.map((f) => f.accept);
			expect(own).toBeDefined();
			expect(offers(own, "br")).toBe(expected === "br");
			expect(sdkAccepts).toEqual([own, own]);
		});
	})
);

describe("the SDK sets no Accept-Encoding of its own", () => {
	const globalFetch = global.fetch;
	afterEach(() => {
		global.fetch = globalFetch;
	});

	it.each(["https://collector.example/v1", "http://collector.example/v1", "//collector.example/v1"])(
		"leaves it out of every request to %s",
		async (endpoint) => {
			const requests = [];
			// Named and shaped like Node's own fetch, so an SDK that special-cased Node's fetch would be caught too.
			// eslint-disable-next-line no-shadow
			global.fetch = function fetch(url, opts) {
				// require('internal/deps/undici/undici')
				// Node < 18 has no global Headers; node-fetch's reads the same forms.
				const HeadersImpl = global.Headers ?? jest.requireActual("node-fetch").Headers;
				requests.push({ url, headers: new HeadersImpl(opts?.headers) });
				return Promise.resolve({
					ok: true,
					status: 200,
					statusText: "OK",
					json: () => Promise.resolve(opts?.method === "GET" ? { experiments: [experiment(0)] } : {}),
					text: () => Promise.resolve(""),
				});
			};
			let SDK;
			jest.isolateModules(() => {
				// eslint-disable-next-line @typescript-eslint/no-var-requires
				SDK = require("../sdk").default;
			});
			const sdk = new SDK({ endpoint, apiKey: "k", application: "website", environment: "test" });
			const context = sdk.createContext(
				{ units: { session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec" } },
				{ publishDelay: -1, refreshPeriod: 0 }
			);
			await context.ready();
			await context.refresh();
			context.treatment("exp_test_ab");
			await context.publish();

			expect(requests.length).toBe(3);
			for (const { headers } of requests) {
				expect(headers.has("accept-encoding")).toBe(false);
			}
		}
	);
});

describe("the SDK passes no Accept-Encoding to the bundled node-fetch", () => {
	const globalFetch = global.fetch;
	const requests = [];

	beforeEach(() => {
		requests.length = 0;
		jest.doMock("node-fetch", () => {
			const real = jest.requireActual("node-fetch");
			// Read with node-fetch's own Headers, so any form it accepts (object, pairs, Headers) is seen.
			const recorder = (url, opts) => {
				requests.push({ url, headers: new real.Headers(opts?.headers) });
				const json = opts?.method === "GET" ? { experiments: [experiment(0)] } : {};
				return Promise.resolve(new real.Response(JSON.stringify(json), { status: 200 }));
			};
			return { __esModule: true, default: recorder, Response: real.Response };
		});
	});

	afterEach(() => {
		global.fetch = globalFetch;
		jest.dontMock("node-fetch");
	});

	it.each(["https://collector.example/v1", "http://collector.example/v1", "//collector.example/v1"])(
		"leaves it out of every request to %s",
		async (endpoint) => {
			let SDK;
			delete global.fetch;
			jest.isolateModules(() => {
				// eslint-disable-next-line @typescript-eslint/no-var-requires
				SDK = require("../sdk").default;
			});
			global.fetch = globalFetch;
			const sdk = new SDK({ endpoint, apiKey: "k", application: "website", environment: "test" });
			const context = sdk.createContext(
				{ units: { session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec" } },
				{ publishDelay: -1, refreshPeriod: 0 }
			);
			await context.ready();
			await context.refresh();
			context.treatment("exp_test_ab");
			await context.publish();

			expect(requests.length).toBe(3);
			for (const { headers } of requests) {
				expect(headers.has("accept-encoding")).toBe(false);
			}
		}
	);
});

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
	function rawDeflateStartingWith0x08(data) {
		const storedBlock = (header, bytes) =>
			Buffer.concat([
				Buffer.from([
					header,
					bytes.length & 255,
					bytes.length >> 8,
					~bytes.length & 255,
					(~bytes.length >> 8) & 255,
				]),
				bytes,
			]);
		return Buffer.concat([storedBlock(0x08, data), storedBlock(0x01, Buffer.alloc(0))]);
	}

	it.each([
		["Br", zlib.brotliCompressSync(json)],
		["BR", zlib.brotliCompressSync(json)],
		["GZIP", zlib.gzipSync(json)],
		["X-GZIP", zlib.gzipSync(json)],
		["Deflate", zlib.deflateSync(json)],
		["DEFLATE", zlib.deflateRawSync(json)],
		// Raw deflate whose first byte looks zlib-wrapped (0x08: a non-final stored block with a padding bit set).
		["Deflate", rawDeflateStartingWith0x08(json)],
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
	])(
		"resolves a %s reply cancelled during %s (same cancellation timing as 1.14.1)",
		async (label, decoder, encode) => {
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
				const response = await fallbackFetch(`${baseUrl}/context`, {
					method: "PUT",
					signal: controller.signal,
				});
				expect(controller.signal.aborted).toBe(true);
				expect(await response.json()).toEqual({ experiments: [] });
			} finally {
				spy.mockRestore();
			}
		}
	);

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

	const fallbackWith = (versions, globals = {}) => {
		const saved = Object.keys(versions).map((key) => [key, Object.getOwnPropertyDescriptor(process.versions, key)]);
		for (const [key, value] of Object.entries(versions)) {
			Object.defineProperty(process.versions, key, { value, configurable: true, enumerable: true });
		}
		Object.assign(global, globals);
		delete global.fetch;
		try {
			let loaded;
			jest.isolateModules(() => {
				// eslint-disable-next-line @typescript-eslint/no-var-requires
				loaded = require("../fetch").default;
			});
			return loaded;
		} finally {
			global.fetch = globalFetch;
			for (const key of Object.keys(globals)) delete global[key];
			for (const [key, descriptor] of saved) {
				if (descriptor) Object.defineProperty(process.versions, key, descriptor);
				else delete process.versions[key];
			}
		}
	};

	it.each([
		["Bun", { bun: "1.4.0" }, {}],
		["Deno", {}, { Deno: {} }],
	])("leaves a mixed-case label to %s's own node-fetch shim", async (_, versions, globals) => {
		const shimFetch = fallbackWith(versions, globals);
		const brotliDecompress = jest.spyOn(zlib, "brotliDecompress");
		try {
			reply = (res) => {
				res.writeHead(200, { "Content-Encoding": "Br" });
				res.end(zlib.brotliCompressSync(json));
			};
			await (await shimFetch(`${baseUrl}/context`, {})).buffer();
			expect(brotliDecompress).not.toHaveBeenCalled();
		} finally {
			brotliDecompress.mockRestore();
		}
	});

	it("leaves a Br body encoded on a Node whose zlib has no Brotli, as node-fetch does", async () => {
		const brotliDecompress = Object.getOwnPropertyDescriptor(zlib, "brotliDecompress");
		Object.defineProperty(zlib, "brotliDecompress", { value: undefined, configurable: true, writable: true });
		try {
			const encoded = zlib.brotliCompressSync(json);
			const response = await serve(200, { "Content-Encoding": "Br" }, encoded);
			expect(await response.buffer()).toEqual(encoded);
		} finally {
			Object.defineProperty(zlib, "brotliDecompress", brotliDecompress);
		}
	});

	// Node 6 (the declared floor) has no zlib.constants and no Brotli; its flush flag is zlib.Z_SYNC_FLUSH.
	it.each([
		["GZIP", () => zlib.gzipSync(json)],
		["Deflate", () => zlib.deflateSync(json)],
		["DEFLATE", () => zlib.deflateRawSync(json)],
		// Truncated: only the lenient flush (zlib.Z_SYNC_FLUSH on Node 6) yields the text.
		["GZIP", () => zlib.gzipSync(json).subarray(0, zlib.gzipSync(json).length - 8)],
	])("decodes a %s body with Node 6's zlib, which has no zlib.constants", async (label, encode) => {
		let decode;
		jest.isolateModules(() => {
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			decode = require("../fetch").decodeIgnoringCodingCase;
		});
		const node6Zlib = {
			Z_SYNC_FLUSH: zlib.constants.Z_SYNC_FLUSH,
			gunzip: zlib.gunzip,
			inflate: zlib.inflate,
			inflateRaw: zlib.inflateRaw,
		};
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		const nodeFetch = require("node-fetch");
		const encoded = encode();
		const response = new nodeFetch.Response(encoded, { status: 200, headers: { "Content-Encoding": label } });
		const decoded = await decode(node6Zlib, nodeFetch, response);
		expect(await decoded.json()).toEqual({ experiments: [] });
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
