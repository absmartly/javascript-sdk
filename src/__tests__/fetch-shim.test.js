// eslint-disable-next-line no-shadow
import { fetch } from "../fetch-shim";
// eslint-disable-next-line no-shadow
import { AbortController } from "../abort";

describe("fetch", () => {
	it("should be a function", () => {
		expect(fetch).toEqual(expect.any(Function));
	});

	describe("fetch()", () => {
		let xhr;

		beforeEach(() => {
			xhr = {
				setRequestHeader: jest.fn(),
				getAllResponseHeaders: jest.fn().mockReturnValue("X-Foo: bar\nX-Foo:baz"),
				open: jest.fn(),
				send: jest.fn(),
				status: 200,
				statusText: "OK",
				responseText: '{"a":"b"}',
				responseURL: "/foo?redirect",
				abort: jest.fn(),
			};

			global.XMLHttpRequest = jest.fn(() => xhr);
		});

		afterEach(() => {
			delete global.XMLHttpRequest;
		});

		it("sanity test", async () => {
			fetch("/foo", { headers: { a: "b" } })
				.then((response) => {
					expect(response).toMatchObject({
						text: expect.any(Function),
						json: expect.any(Function),
						blob: expect.any(Function),
						clone: expect.any(Function),
						headers: expect.any(Object),
					});
					expect(response.clone()).not.toBe(response);
					expect(response.clone().url).toEqual("/foo?redirect");
					expect(response.headers.get).toEqual(expect.any(Function));
					expect(response.headers.get("x-foo")).toEqual("bar,baz");
					return response.json();
				})
				.then((data) => {
					expect(data).toEqual({ a: "b" });

					expect(xhr.setRequestHeader).toHaveBeenCalledTimes(1);
					expect(xhr.setRequestHeader).toHaveBeenCalledWith("a", "b");
					expect(xhr.open).toHaveBeenCalledTimes(1);
					expect(xhr.open).toHaveBeenCalledWith("get", "/foo", true);
					expect(xhr.send).toHaveBeenCalledTimes(1);
					expect(xhr.send).toHaveBeenCalledWith(null);
				});

			expect(xhr.onload).toEqual(expect.any(Function));
			expect(xhr.onerror).toEqual(expect.any(Function));
			expect(xhr.onabort).toEqual(expect.any(Function));

			xhr.onload();
		});

		it("handles empty header values", async () => {
			xhr.getAllResponseHeaders = jest.fn().mockReturnValue("Server: \nX-Foo:baz");
			fetch("/foo").then((response) => {
				expect(response.headers.get("server")).toEqual("");
				expect(response.headers.get("X-foo")).toEqual("baz");
			});

			xhr.onload();
		});

		it("adds and removes the abort event listener", async () => {
			const controller = new AbortController();
			jest.spyOn(controller.signal, "addEventListener");
			jest.spyOn(controller.signal, "removeEventListener");

			fetch("/foo", {
				signal: controller.signal,
			})
				.then((response) => {
					return response.json();
				})
				.then((data) => {
					expect(xhr.abort).not.toHaveBeenCalled();
					expect(data).toEqual({ a: "b" });
					expect(controller.signal.addEventListener).toHaveBeenCalledTimes(1);
					expect(controller.signal.removeEventListener).toHaveBeenCalledTimes(1);
				});

			xhr.onload();
		});

		it("adds and removes the abort event listener on abort", async () => {
			const controller = new AbortController();

			jest.spyOn(controller.signal, "addEventListener");
			jest.spyOn(controller.signal, "removeEventListener");

			fetch("/foo", {
				signal: controller.signal,
			}).catch((error) => {
				expect(error.name).toBe("AbortError");
				expect(xhr.abort).toHaveBeenCalledTimes(1);
				expect(controller.signal.addEventListener).toHaveBeenCalledTimes(1);
				expect(controller.signal.removeEventListener).toHaveBeenCalledTimes(1);
			});

			controller.abort();
			xhr.onabort();
		});

		it("adds and removes the abort event listener on error", async () => {
			const controller = new AbortController();

			jest.spyOn(controller.signal, "addEventListener");
			jest.spyOn(controller.signal, "removeEventListener");

			fetch("/foo", {
				signal: controller.signal,
			}).catch(() => {
				expect(xhr.abort).not.toHaveBeenCalled();
				expect(controller.signal.addEventListener).toHaveBeenCalledTimes(1);
				expect(controller.signal.removeEventListener).toHaveBeenCalledTimes(1);
			});

			xhr.onerror();
		});
	});
});

describe("fetch implementation resolver", () => {
	it("should resolve to a function, never undefined", async () => {
		const fetchModule = await import("../fetch");
		const fetchImpl = fetchModule.default;
		expect(fetchImpl).not.toBeUndefined();
		expect(typeof fetchImpl).toBe("function");
	});
});

describe("fetch implementation resolver: decodesBrotli", () => {
	const originalFetch = global.fetch;

	const load = (opts = {}) => {
		const { versions = {}, globals = {} } = opts;
		const globalFetch = "fetch" in opts ? opts.fetch : originalFetch;
		const saved = Object.keys(versions).map((key) => [key, Object.getOwnPropertyDescriptor(process.versions, key)]);
		for (const [key, value] of Object.entries(versions)) {
			Object.defineProperty(process.versions, key, { value, configurable: true, enumerable: true });
		}
		Object.assign(global, globals);
		if (globalFetch === undefined) delete global.fetch;
		else global.fetch = globalFetch;
		try {
			let decodesBrotli;
			jest.isolateModules(() => {
				// eslint-disable-next-line @typescript-eslint/no-var-requires
				decodesBrotli = require("../fetch").decodesBrotli;
			});
			return decodesBrotli;
		} finally {
			global.fetch = originalFetch;
			for (const key of Object.keys(globals)) delete global[key];
			for (const [key, descriptor] of saved) {
				if (descriptor) Object.defineProperty(process.versions, key, descriptor);
				else delete process.versions[key];
			}
		}
	};

	// node-fetch 2.3.0 keeps a caller's Accept-Encoding but cannot decode br.
	function nodeFetchLike() {
		return Promise.resolve();
	}
	nodeFetchLike.isRedirect = () => false;

	// The two shapes of Node's own fetch, rebuilt from their source text so the test does not depend on the
	// host Node: Node 18 to 21 delegate to lazyUndici(), Node 20+ require Node's internal undici.
	const fetchShaped = (fnName, body) =>
		new Function(`return function ${fnName}(input, init = undefined) {${body}}`)();
	const node18Body = " return lazyUndici().fetch(input, init); ";
	const node20Body =
		" const undiciModule = require('internal/deps/undici/undici'); return undiciModule.fetch(input, init); ";

	it("is true for Node's own fetch", () => {
		expect(load({ fetch: fetchShaped("fetch", node20Body), versions: { node: "24.11.1" } })).toBe(true);
	});

	it("is true for the Node 18 to 21 and the Node 20+ shapes of Node's own fetch", () => {
		expect(load({ fetch: fetchShaped("fetch", node18Body), versions: { node: "18.20.8" } })).toBe(true);
		expect(load({ fetch: fetchShaped("fetch", node20Body), versions: { node: "20.19.5" } })).toBe(true);
	});

	// Node's own fetch decodes `Br` or `GZIP` only from Node 18.17, 20.1 and 21 (undici 5.22).
	it.each([
		["18.16.1", false],
		["18.17.0", true],
		["19.9.0", false],
		["20.0.0", false],
		["20.1.0", true],
		["21.0.0", true],
		["24.11.1", true],
	])("on Node %s is %s for Node's own fetch", (node, expected) => {
		expect(load({ fetch: fetchShaped("fetch", node18Body), versions: { node } })).toBe(expected);
	});

	it("is true for the bundled node-fetch on a Node whose own fetch is too old", () => {
		expect(load({ fetch: undefined, versions: { node: "18.16.1" } })).toBe(true);
	});

	it("is false for those shapes under another name", () => {
		expect(load({ fetch: fetchShaped("wrapped", node18Body) })).toBe(false);
		expect(load({ fetch: fetchShaped("wrapped", node20Body) })).toBe(false);
		expect(load({ fetch: fetchShaped("fetchWrapped", node18Body) })).toBe(false);
	});

	it("is false for a fetch that only mentions Node's undici loader", () => {
		const mentions = " /* lazyUndici() internal/deps/undici/undici */ return originalFetch(input, init); ";
		expect(load({ fetch: fetchShaped("fetch", mentions) })).toBe(false);
		expect(load({ fetch: fetchShaped("fetch", " return mylazyUndici().fetch(input, init); ") })).toBe(false);
	});

	it("is false for a global fetch the application installed, on any Node", () => {
		expect(load({ fetch: nodeFetchLike })).toBe(false);
		expect(load({ fetch: (url, opts) => originalFetch(url, opts) })).toBe(false);
		function undiciFetch(url, opts) {
			return originalFetch(url, opts);
		}
		const namedFetch = {
			fetch(url, opts) {
				// undici
				return undiciFetch(url, opts);
			},
		}.fetch;
		expect(load({ fetch: undiciFetch })).toBe(false);
		expect(namedFetch.name).toBe("fetch");
		expect(load({ fetch: namedFetch })).toBe(false);
	});

	it("loads zlib for the node-fetch fallback through the module's require before Node 20.16", () => {
		const getBuiltinModule = Object.getOwnPropertyDescriptor(process, "getBuiltinModule");
		Object.defineProperty(process, "getBuiltinModule", { value: undefined, configurable: true });
		try {
			expect(load({ fetch: undefined })).toBe(true);
		} finally {
			if (getBuiltinModule) Object.defineProperty(process, "getBuiltinModule", getBuiltinModule);
			else delete process.getBuiltinModule;
		}
	});

	it("loads no zlib where neither process.getBuiltinModule nor a CommonJS require exists", () => {
		let nodeZlib;
		jest.isolateModules(() => {
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			nodeZlib = require("../fetch").nodeZlib;
		});
		expect(nodeZlib({}, undefined)).toBeUndefined();
		expect(nodeZlib({}, {})).toBeUndefined();
		expect(
			nodeZlib(
				{},
				{
					require: () => {
						throw new Error("Cannot find module 'zlib'");
					},
				}
			)
		).toBeUndefined();
		expect(nodeZlib({}, module).gunzipSync).toEqual(expect.any(Function));
		expect(nodeZlib({ getBuiltinModule: () => "builtin" }, undefined)).toBe("builtin");
	});

	it("is false for the node-fetch fallback when the builtin loader returns no zlib", () => {
		const getBuiltinModule = Object.getOwnPropertyDescriptor(process, "getBuiltinModule");
		Object.defineProperty(process, "getBuiltinModule", { value: () => undefined, configurable: true });
		try {
			expect(load({ fetch: undefined })).toBe(false);
		} finally {
			if (getBuiltinModule) Object.defineProperty(process, "getBuiltinModule", getBuiltinModule);
			else delete process.getBuiltinModule;
		}
	});

	it("is false on a Node without Brotli, with either fetch", () => {
		expect(load({ versions: { brotli: undefined } })).toBe(false);
		expect(load({ fetch: undefined, versions: { brotli: undefined } })).toBe(false);
	});

	it("is false outside Node (Bun, Deno, other runtimes)", () => {
		function nativeFetch() {
			return Promise.resolve();
		}
		expect(load({ fetch: nativeFetch, versions: { bun: "1.4.0" } })).toBe(false);
		expect(load({ fetch: undefined, versions: { bun: "1.4.0", brotli: "1.1.0" } })).toBe(false);
		expect(load({ fetch: undefined, globals: { Deno: {} } })).toBe(false);
		expect(load({ fetch: undefined, versions: { node: undefined } })).toBe(false);
	});

	it("is false in a browser and in a web worker", () => {
		expect(load({ globals: { window: { document: {}, fetch: originalFetch } } })).toBe(false);
		expect(
			load({
				globals: { self: Object.assign(new (class DedicatedWorkerGlobalScope {})(), { fetch: originalFetch }) },
			})
		).toBe(false);
	});
});
