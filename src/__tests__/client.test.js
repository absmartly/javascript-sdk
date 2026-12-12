import Client from "../client";
// eslint-disable-next-line no-shadow
import fetch from "../fetch";
// eslint-disable-next-line no-shadow
import { AbortController } from "../abort";
import { AbortError, RetryError, TimeoutError } from "../errors"; //eslint-disable-line no-shadow

jest.mock("../fetch");

describe("Client", () => {
	beforeEach(() => {
		jest.useFakeTimers("legacy");
		jest.spyOn(global, "setTimeout");
	});

	afterEach(() => {
		fetch.mockReset();
	});

	function advanceFakeTimers() {
		return new Promise((resolve) => {
			let iterations = 0;

			const advance = () => {
				jest.advanceTimersByTime(100);

				if (++iterations <= 50) {
					Promise.resolve().then(advance);
				} else {
					resolve();
				}
			};

			Promise.resolve().then(advance);
		});
	}

	const endpoint = "test.absmartly.com:8080/v1";
	const apiKey = "5ebf06d8cb5d8137290c4abb64155584fbdb64d8";
	const agent = "javascript-client";
	const environment = "test";
	const application = {
		name: "test_app",
		version: 1_000_000,
	};

	const units = {
		session_id: "dca367dcda209b5197f5f83aee862c7bfb09dc68",
	};

	const clientOptions = {
		endpoint,
		agent,
		environment,
		apiKey,
		application,
		keepalive: true,
		timeout: 5000,
		retries: 3,
	};

	const defaultMockResponse = {
		units,
	};

	const goals = [
		{
			name: "goal1",
			value: [123],
			achievedAt: 123456789,
		},
	];

	const exposures = [
		{
			name: "exp_test",
			variant: 1,
			exposedAt: 123456789,
			assigned: true,
		},
	];

	const attributes = [
		{
			name: "exp_test",
			value: "1",
			setAt: 123456789,
		},
	];

	const publishedAt = 1234567890;

	function responseMock(statusCode, statusText, response) {
		return {
			ok: statusCode >= 200 && statusCode <= 299,
			status: statusCode,
			statusText,
			text: () => Promise.resolve(response),
			json: () => Promise.resolve(JSON.parse(JSON.stringify(response))),
		};
	}

	function mockFetch(delay, response) {
		return (url, opts) => {
			if (delay > 0) {
				return new Promise((resolve, reject) => {
					const timeout = setTimeout(() => {
						resolve(response);
					}, delay);

					if (opts.signal) {
						opts.signal.onabort = () => {
							clearTimeout(timeout);
							reject(new AbortError());
						};
					}
				});
			}

			return new Promise.resolve(response);
		};
	}

	it("constructor() should validate options", (done) => {
		const deleteOption = (options, key) => {
			const result = Object.assign({}, options);
			delete result[key];

			return result;
		};

		const emptyOption = (options, key) => {
			const result = Object.assign({}, options);
			result[key] = "";

			return result;
		};

		for (const key of ["apiKey", "application", "endpoint", "environment"]) {
			expect(() => new Client(deleteOption(clientOptions, key))).toThrow();
			expect(() => new Client(emptyOption(clientOptions, key))).toThrow();
		}
		expect(() => new Client(emptyOption(clientOptions, "agent"))).toThrow();

		done();
	});

	it("constructor() should accept string application", (done) => {
		const options = Object.assign({}, clientOptions, { application: "website" });

		expect(() => new Client(options)).not.toThrow();

		done();
	});

	it("createContext() calls endpoint", (done) => {
		fetch.mockResolvedValue(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.createContext({
				units,
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenCalledWith(`${endpoint}/context`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({
						units,
					}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toStrictEqual(defaultMockResponse);

				done();
			});
	});

	it("getContext() calls endpoint with correct query", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client.getContext().then((response) => {
			expect(fetch).toHaveBeenCalledTimes(1);
			expect(fetch).toHaveBeenCalledWith(`${endpoint}/context?application=test_app&environment=test`, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					"X-API-Key": apiKey,
					"X-Agent": "javascript-client",
					"X-Environment": "test",
					"X-Application": "test_app",
					"X-Application-Version": 1000000,
					"Accept-Encoding": "br, gzip",
				},
				keepalive: true,
				signal: expect.any(Object),
			});

			expect(response).toEqual(defaultMockResponse);

			done();
		});
	});

	describe("context fetch Accept-Encoding", () => {
		const fetchModule = jest.requireMock("../fetch");
		const contextAcceptEncoding = async () => {
			fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));
			await new Client(clientOptions).getContext();
			return fetch.mock.calls[fetch.mock.calls.length - 1][1].headers;
		};
		// Runs fn with process.versions[key] replaced (undefined removes it), then restores it.
		const withVersion = async (key, value, fn) => {
			const original = Object.getOwnPropertyDescriptor(process.versions, key);
			Object.defineProperty(process.versions, key, { value, configurable: true, enumerable: true });
			try {
				return await fn();
			} finally {
				if (original) Object.defineProperty(process.versions, key, original);
				else delete process.versions[key];
			}
		};

		afterEach(() => {
			delete global.window;
			delete global.self;
			delete global.Deno;
			fetchModule.usesNodeFetchFallback = false;
		});

		it("lists br and gzip on the context GET with Node's own fetch", async () => {
			expect((await contextAcceptEncoding())["Accept-Encoding"]).toBe("br, gzip");
		});

		it("lists br and gzip with the bundled node-fetch fallback on Node < 18", async () => {
			fetchModule.usesNodeFetchFallback = true;
			await withVersion("node", "16.20.2", async () => {
				expect((await contextAcceptEncoding())["Accept-Encoding"]).toBe("br, gzip");
			});
		});

		it("leaves Accept-Encoding to an application's global fetch on Node < 18", async () => {
			await withVersion("node", "16.20.2", async () => {
				expect(await contextAcceptEncoding()).not.toHaveProperty("Accept-Encoding");
			});
		});

		it("leaves Accept-Encoding to the runtime when it has no brotli", async () => {
			await withVersion("brotli", undefined, async () => {
				expect(await contextAcceptEncoding()).not.toHaveProperty("Accept-Encoding");
			});
		});

		it("leaves Accept-Encoding to Bun and Deno", async () => {
			await withVersion("bun", "1.4.0", async () => {
				expect(await contextAcceptEncoding()).not.toHaveProperty("Accept-Encoding");
			});
			global.Deno = {};
			expect(await contextAcceptEncoding()).not.toHaveProperty("Accept-Encoding");
		});

		it("leaves Accept-Encoding to a runtime that is not Node", async () => {
			await withVersion("node", undefined, async () => {
				expect(await contextAcceptEncoding()).not.toHaveProperty("Accept-Encoding");
			});
		});

		it("leaves Accept-Encoding to the browser", async () => {
			global.window = { document: {} };
			const headers = await contextAcceptEncoding();
			expect(headers).not.toHaveProperty("Accept-Encoding");
			expect(headers["X-API-Key"]).toBe(apiKey);
		});

		it("leaves Accept-Encoding to a web worker", async () => {
			global.self = new (class DedicatedWorkerGlobalScope {})();
			expect(await contextAcceptEncoding()).not.toHaveProperty("Accept-Encoding");
		});

		it("is not sent on the publish PUT or on other GETs", async () => {
			fetch.mockResolvedValue(responseMock(200, "OK", defaultMockResponse));
			const client = new Client(clientOptions);
			await client.publish({ units: [], hashed: true });
			await client.get({ path: "/other" });
			for (const [, opts] of fetch.mock.calls) {
				expect(opts.headers).not.toHaveProperty("Accept-Encoding");
			}
		});
	});

	it("request() retries on connection error", (done) => {
		fetch
			.mockRejectedValueOnce(new Error("error 1"))
			.mockRejectedValueOnce(new Error("error 2"))
			.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(3);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});

		advanceFakeTimers();
	});

	it("request() stops retrying after options.retries", (done) => {
		fetch
			.mockRejectedValueOnce(new Error("error 1"))
			.mockRejectedValueOnce(new Error("error 2"))
			.mockRejectedValueOnce(new Error("error 3"))
			.mockRejectedValueOnce(new Error("error 4"))
			.mockRejectedValueOnce(new Error("error 5"))
			.mockRejectedValueOnce(new Error("error 6"))
			.mockRejectedValueOnce(new Error("error 7"));

		jest.spyOn(Math, "random");
		Math.random.mockReturnValue(0.0);

		const options = Object.assign({}, clientOptions, { retries: 5, timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.catch((error) => {
				expect(fetch).toHaveBeenCalledTimes(6);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(error).toBeInstanceOf(RetryError);
				expect(setTimeout).toHaveBeenCalledTimes(6);
				expect(setTimeout.mock.calls.map((x) => x[1]).reduce((x, y) => x + y)).toBeLessThanOrEqual(5000 + 1675);

				done();
			});

		advanceFakeTimers();
	});

	it("request() does not retry with options.retries == 0", (done) => {
		fetch.mockRejectedValueOnce(new Error("error 1"));

		jest.spyOn(Math, "random");
		Math.random.mockReturnValue(0.0);

		const options = Object.assign({}, clientOptions, { retries: 0, timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.catch((error) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(error.message).toEqual("error 1");
				expect(setTimeout).toHaveBeenCalledTimes(1);
				expect(setTimeout.mock.calls.map((x) => x[1]).reduce((x, y) => x + y)).toBe(5000);

				done();
			});

		advanceFakeTimers();
	});

	it("request() stops retrying after options.timeout", (done) => {
		fetch
			.mockRejectedValueOnce(new Error("error 1"))
			.mockRejectedValueOnce(new Error("error 2"))
			.mockRejectedValueOnce(new Error("error 3"))
			.mockRejectedValueOnce(new Error("error 4"))
			.mockRejectedValueOnce(new Error("error 5"))
			.mockRejectedValueOnce(new Error("error 6"))
			.mockRejectedValueOnce(new Error("error 7"));

		jest.spyOn(Math, "random");
		Math.random.mockReturnValue(1.0);

		const options = Object.assign({}, clientOptions, { retries: 5, timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.catch((error) => {
				expect(fetch).toHaveBeenCalledTimes(6);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(error).toBeInstanceOf(RetryError);
				expect(setTimeout).toHaveBeenCalledTimes(6);
				expect(setTimeout.mock.calls.map((x) => x[1]).reduce((x, y) => x + y)).toBeCloseTo(5000 + 1675, 3);

				done();
			});

		advanceFakeTimers();
	});

	it("request() does not abort before options.timeout", (done) => {
		fetch.mockImplementation(mockFetch(1000, responseMock(200, "OK", defaultMockResponse)));

		const options = Object.assign({}, clientOptions, { timeout: 2000 });
		const client = new Client(options);

		client
			.request({
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.then((response) => {
				expect(response).toStrictEqual(defaultMockResponse);

				done();
			})
			.catch((error) => {
				done(error);
			});

		advanceFakeTimers();
	});

	it("request() aborts after options.timeout", (done) => {
		fetch.mockImplementation(mockFetch(2000, responseMock(200, "OK", defaultMockResponse)));

		const options = Object.assign({}, clientOptions, { timeout: 1000 });
		const client = new Client(options);

		client
			.request({
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.then(() => {
				done("unexpected");
			})
			.catch((error) => {
				expect(error).toBeInstanceOf(TimeoutError);

				done();
			});

		advanceFakeTimers();
	});

	it("request() aborts when abort() is called", (done) => {
		fetch.mockImplementation(mockFetch(3000, responseMock(200, "OK", defaultMockResponse)));

		const aborter = new AbortController();
		const options = Object.assign({}, clientOptions, { timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
				signal: aborter.signal,
			})
			.then(() => {
				done("unexpected");
			})
			.catch((error) => {
				expect(error).toBeInstanceOf(AbortError);

				done();
			});

		setTimeout(() => {
			aborter.abort();
		}, 500);

		advanceFakeTimers();
	});

	it("request() aborts when abort() is called during a retry wait", (done) => {
		fetch
			.mockRejectedValueOnce(new Error("error 1"))
			.mockRejectedValueOnce(new Error("error 2"))
			.mockRejectedValueOnce(new Error("error 3"))
			.mockRejectedValueOnce(new Error("error 4"))
			.mockRejectedValueOnce(new Error("error 5"))
			.mockRejectedValueOnce(new Error("error 6"))
			.mockRejectedValueOnce(new Error("error 7"));

		jest.spyOn(Math, "random");
		Math.random.mockReturnValue(1.0);

		const aborter = new AbortController();
		const options = Object.assign({}, clientOptions, { retries: 7, timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
				signal: aborter.signal,
			})
			.then(() => {
				done("unexpected");
			})
			.catch((error) => {
				expect(error).toBeInstanceOf(AbortError);

				done();
			});

		setTimeout(() => {
			aborter.abort();
		}, 500);

		advanceFakeTimers();
	});

	it("request() cleans up signal event listener on error", (done) => {
		fetch.mockRejectedValueOnce(new Error("error 1"));

		const aborter = new AbortController();
		jest.spyOn(aborter.signal, "addEventListener");
		jest.spyOn(aborter.signal, "removeEventListener");

		const options = Object.assign({}, clientOptions, { retries: 0, timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
				signal: aborter.signal,
			})
			.then(() => {
				done("unexpected");
			})
			.catch(() => {
				expect(aborter.signal.addEventListener).toHaveBeenCalledTimes(1);
				expect(aborter.signal.removeEventListener).toHaveBeenCalledTimes(1);

				done();
			});
	});

	it("request() cleans up signal event listener on success", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const aborter = new AbortController();
		jest.spyOn(aborter.signal, "addEventListener");
		jest.spyOn(aborter.signal, "removeEventListener");

		const options = Object.assign({}, clientOptions, { retries: 0, timeout: 5000 });
		const client = new Client(options);

		client
			.request({
				method: "PUT",
				path: "/context",
				query: { a: 1 },
				body: {},
				signal: aborter.signal,
			})
			.then(() => {
				expect(aborter.signal.addEventListener).toHaveBeenCalledTimes(1);
				expect(aborter.signal.removeEventListener).toHaveBeenCalledTimes(1);

				done();
			})
			.catch((error) => {
				done(error);
			});
	});

	it("request() stops retrying on bad request", (done) => {
		fetch.mockResolvedValueOnce(responseMock(400, "bad request", "bad request error text"));

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "POST",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.catch((error) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(error.message).toEqual("bad request error text");

				done();
			});
	});

	it("request() retries on server errors", (done) => {
		fetch
			.mockResolvedValueOnce(responseMock(500, "server error", "server error text"))
			.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "POST",
				path: "/context",
				query: { a: 1 },
				body: {},
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(2);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});

		advanceFakeTimers();
	});

	it("request() should encode url query parameters", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
				query: { a: 1, b: "ã=á" },
				body: {},
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?a=1&b=%C3%A3%3D%C3%A1`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("request() should not throw on unmatched surrogates in query parameters", () => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		// A lone UTF-16 surrogate is accepted JavaScript string content but is not
		// valid UTF-8; unlike URLSearchParams (which substitutes U+FFFD),
		// encodeURIComponent() throws URIError on it directly, so it must be
		// normalized to well-formed UTF-16 first.
		return client
			.request({
				method: "GET",
				path: "/context",
				query: { application: "\uD800" },
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?application=%EF%BF%BD`, expect.any(Object));

				expect(response).toEqual(defaultMockResponse);
			});
	});

	it("request() should omit query parameters if dict empty", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
				query: {},
				body: {},
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: JSON.stringify({}),
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("request() should call fetch with an empty body if not specified", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: undefined,
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("request() should set applications headers for string application", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(Object.assign({}, clientOptions, { application: "website" }));

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "website",
						"X-Application-Version": 0,
					},
					keepalive: true,
					body: undefined,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("request() should not send headers when auth argument is false", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(Object.assign({}, clientOptions, { application: "website" }));

		client
			.request({
				auth: false,
				method: "PUT",
				path: "/context",
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context`, {
					method: "PUT",
					body: undefined,
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("request() should still send headers when auth is explicitly true (deprecated)", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));
		const warnSpy = jest.spyOn(console, "warn").mockImplementation();

		const client = new Client(clientOptions);

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: undefined,
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(warnSpy).toHaveBeenCalledWith(
					"[ABsmartly] The `auth` option is deprecated. Auth headers are now sent by default. Remove `auth: true` from your request options."
				);

				expect(response).toEqual(defaultMockResponse);

				warnSpy.mockRestore();
				done();
			});
	});

	it("get() should send a GET request with headers", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.get({
				path: "/context",
				query: { application: "test_app", environment: "test" },
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?application=test_app&environment=test`, {
					method: "GET",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
						"Accept-Encoding": "br, gzip",
					},
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("get() should not send headers when auth is false", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(Object.assign({}, clientOptions, { application: "website" }));

		client
			.get({
				auth: false,
				path: "/context",
				query: { application: "website", environment: "test" },
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?application=website&environment=test`, {
					method: "GET",
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("getUnauthed() should forward to get()", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.getUnauthed({
				path: "/context",
				query: { application: "test_app", environment: "test" },
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenLastCalledWith(`${endpoint}/context?application=test_app&environment=test`, {
					method: "GET",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
						"Accept-Encoding": "br, gzip",
					},
					body: undefined,
					keepalive: true,
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("publish() calls endpoint", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.publish({
				units,
				publishedAt,

				goals,
				exposures,
				attributes,
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					keepalive: true,
					body: JSON.stringify({
						units,
						publishedAt,

						goals,
						exposures,
						attributes,
					}),
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("publish() should omit empty arrays", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.publish({
				units,
				publishedAt,

				goals: [],
				exposures: [],
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					keepalive: true,
					body: JSON.stringify({
						units,
						publishedAt,
					}),
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("publish() should set publishedAt if not present", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));
		jest.spyOn(Date, "now").mockReturnValue(publishedAt + 100);

		const client = new Client(clientOptions);

		client
			.publish({
				units,

				goals: [],
				exposures: [],
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					keepalive: true,
					body: JSON.stringify({
						units,
						publishedAt: publishedAt + 100,
					}),
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	it("constructor() should accept custom agent string", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const customAgent = "custom-agent";
		const client = new Client({ ...clientOptions, agent: customAgent });

		client
			.request({
				auth: true,
				method: "PUT",
				path: "/context",
			})
			.then(() => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": customAgent,
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					body: undefined,
					keepalive: true,
					signal: expect.any(Object),
				});

				done();
			});
	});

	it("publish() should retain the 1.13 body shape even for extra input metadata", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client(clientOptions);

		client
			.publish({
				units,
				publishedAt,
				sdkVersion: "1.2.3",
				goals: [],
				exposures: [],
			})
			.then(() => {
				const body = JSON.parse(fetch.mock.calls[0][1].body);
				expect(body).not.toHaveProperty("sdkVersion");

				done();
			});
	});

	it("getAgent() should return default agent when not specified", () => {
		const { agent: _, ...optionsWithoutAgent } = clientOptions;
		const client = new Client(optionsWithoutAgent);
		expect(client.getAgent()).toEqual("javascript-client");
	});

	it("getAgent() should return custom agent when specified", () => {
		const client = new Client({ ...clientOptions, agent: "custom-sdk" });
		expect(client.getAgent()).toEqual("custom-sdk");
	});

	it("getApplication() should return normalized application object", () => {
		const client = new Client(clientOptions);
		expect(client.getApplication()).toEqual({ name: "test_app", version: 1000000 });
	});

	it("getApplication() should normalize string application to object", () => {
		const client = new Client({ ...clientOptions, application: "website" });
		expect(client.getApplication()).toEqual({ name: "website", version: 0 });
	});

	it("getApplication() should accept semver string version", () => {
		const client = new Client({ ...clientOptions, application: { name: "website", version: "1.2.3" } });
		expect(client.getApplication()).toEqual({ name: "website", version: "1.2.3" });
	});

	it("getEnvironment() should return the environment", () => {
		const client = new Client(clientOptions);
		expect(client.getEnvironment()).toEqual(environment);
	});

	it("publish() should not have the keepalive flag if specified", (done) => {
		fetch.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

		const client = new Client({ ...clientOptions, keepalive: false });

		client
			.publish({
				units,
				publishedAt,
				goals: [],
				exposures: [],
			})
			.then((response) => {
				expect(fetch).toHaveBeenCalledTimes(1);
				expect(fetch).toHaveBeenCalledWith(`${endpoint}/context`, {
					method: "PUT",
					headers: {
						"Content-Type": "application/json",
						"X-API-Key": apiKey,
						"X-Agent": "javascript-client",
						"X-Environment": "test",
						"X-Application": "test_app",
						"X-Application-Version": 1000000,
					},
					keepalive: false,
					body: JSON.stringify({
						units,
						publishedAt,
					}),
					signal: expect.any(Object),
				});

				expect(response).toEqual(defaultMockResponse);

				done();
			});
	});

	describe("timeout option", () => {
		it("should accept an explicit timeout of 0", () => {
			const client = new Client({ endpoint, agent, environment, apiKey, application, timeout: 0 });
			expect(client).toBeInstanceOf(Client);
		});

		it("should still retry a failing-then-succeeding request when timeout is 0 (no deadline)", (done) => {
			fetch
				.mockResolvedValueOnce(responseMock(500, "server error", "server error text"))
				.mockResolvedValueOnce(responseMock(200, "OK", defaultMockResponse));

			const client = new Client(Object.assign({}, clientOptions, { timeout: 0, retries: 5 }));

			client
				.request({
					method: "GET",
					path: "/context",
				})
				.then((response) => {
					expect(fetch).toHaveBeenCalledTimes(2);
					expect(response).toEqual(defaultMockResponse);

					done();
				});

			advanceFakeTimers();
		});

		// A request timeout of 0 means no deadline for that request, not "use the client timeout".
		it("should not abort a request whose own timeout is 0, even with a client timeout", (done) => {
			let aborted = false;
			fetch.mockImplementation(
				(_url, opts) =>
					new Promise((resolve) => {
						opts.signal.addEventListener("abort", () => {
							aborted = true;
						});
						setTimeout(() => resolve(responseMock(200, "OK", defaultMockResponse)), 500);
					})
			);
			const client = new Client(Object.assign({}, clientOptions, { timeout: 200, retries: 0 }));

			client.request({ method: "GET", path: "/context", timeout: 0 }).then((response) => {
				expect(aborted).toBe(false);
				expect(response).toEqual(defaultMockResponse);
				done();
			}, done);

			jest.advanceTimersByTime(500);
		});

		it("should retry without a deadline until the retries run out when timeout is 0", (done) => {
			fetch.mockRejectedValue(new Error("connection refused"));
			const client = new Client(Object.assign({}, clientOptions, { timeout: 0, retries: 4 }));

			client.request({ method: "PUT", path: "/context" }).catch(() => {
				expect(fetch).toHaveBeenCalledTimes(5);
				done();
			});

			advanceFakeTimers();
		});
	});
});
