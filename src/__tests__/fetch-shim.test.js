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

	// Loads a fresh ../fetch with the given globals and process.versions overrides. An explicit
	// `fetch: undefined` removes the global fetch (so ../fetch picks the node-fetch fallback); an omitted
	// `fetch` keeps Node's own.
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

	it("is true for Node's own fetch", () => {
		expect(load()).toBe(true);
	});

	it("is true for the bundled node-fetch when Node has no global fetch", () => {
		let usedGlobalFetch;
		jest.isolateModules(() => {
			delete global.fetch;
			try {
				// eslint-disable-next-line @typescript-eslint/no-var-requires
				usedGlobalFetch = require("../fetch").default.name === "bound fetch";
			} finally {
				global.fetch = originalFetch;
			}
		});
		expect(usedGlobalFetch).toBe(false);
		expect(load({ fetch: undefined })).toBe(true);
	});

	it("is false for a global fetch the application installed, on any Node", () => {
		expect(load({ fetch: nodeFetchLike })).toBe(false);
		expect(load({ fetch: (url, opts) => originalFetch(url, opts) })).toBe(false);
		// Named after undici, or named fetch and mentioning it, but not Node's own fetch.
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

	it("is false on a Node without Brotli, with either fetch", () => {
		expect(load({ versions: { brotli: undefined } })).toBe(false);
		expect(load({ fetch: undefined, versions: { brotli: undefined } })).toBe(false);
	});

	it("is false outside Node (Bun, Deno, other runtimes)", () => {
		function nativeFetch() {
			return Promise.resolve();
		}
		expect(load({ fetch: nativeFetch, versions: { bun: "1.4.0" } })).toBe(false);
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
