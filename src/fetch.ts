import { isLongLivedApp, isWorker } from "./utils";
import fetchShim from "./fetch-shim";

function getFetchImplementation() {
	if (isLongLivedApp()) {
		if (window.fetch) {
			return window.fetch.bind(window);
		}
		return fetchShim;
	}

	if (isWorker()) {
		if (self.fetch) {
			return self.fetch.bind(self);
		}
		return fetchShim;
	}

	const globalObj = typeof globalThis !== "undefined" ? globalThis : typeof global !== "undefined" ? global : undefined;

	if (globalObj !== undefined) {
		const globalFetch = (globalObj as { fetch?: typeof fetch }).fetch;
		if (globalFetch) {
			decodesBrotli = hasNodeBrotli() && isNodeBuiltinFetch(globalFetch) && builtinFetchIgnoresCodingCase();
			return globalFetch.bind(globalObj);
		}
		const zlib = hasNodeBrotli()
			? nodeZlib(process, typeof module !== "undefined" ? (module as unknown as Record<string, unknown>) : undefined)
			: undefined;
		decodesBrotli = zlib !== undefined;
		return function (url: string, opts: Record<string, unknown>) {
			return import("node-fetch").then((fetchNode) =>
				fetchNode
					.default(url.replace(/^\/\//g, "https://"), opts)
					.then((response) =>
						zlib && String(opts?.method).toUpperCase() !== "HEAD"
							? decodeIgnoringCodingCase(zlib, fetchNode, response, opts?.signal as AbortSignal | undefined)
							: response
					)
			);
		};
	}

	return undefined;
}

// Whether the client may ask the picked fetch for br on the context GET.
/** @internal */
export let decodesBrotli = false;

// Bun and Deno report a Node version too, but their fetch and node-fetch shims decode content-codings themselves.
function hasNodeBrotli() {
	if (typeof process === "undefined" || !process.versions?.node || !process.versions.brotli) return false;
	return !process.versions.bun && !(typeof globalThis !== "undefined" && "Deno" in globalThis);
}

// Node's own fetch is a function named `fetch` whose source loads Node's bundled undici: `lazyUndici()` on
// Node 18, `require('internal/deps/undici/undici')` from Node 20. Application code cannot require Node's
// `internal/` modules, so a polyfill, a wrapper (even one named after undici) or a native fetch does not match.
function isNodeBuiltinFetch(f: (...args: never[]) => unknown) {
	if (f.name !== "fetch") return false;
	const source = Function.prototype.toString.call(f);
	return /\blazyUndici\(\)\.fetch\(/.test(source) || source.indexOf("'internal/deps/undici/undici'") !== -1;
}

// Node's own fetch matches content-codings case-insensitively (RFC 9110) from the undici it bundles in Node 18.17,
// 20.1 and 21 (undici 5.22). Older ones leave a `Br` or `GZIP` body encoded, so the SDK does not ask them for br.
function builtinFetchIgnoresCodingCase() {
	const [major, minor] = String(process.versions.node)
		.split(".")
		.map((part) => parseInt(part, 10));
	return major >= 21 || (major === 20 && minor >= 1) || (major === 18 && minor >= 17);
}

type Zlib = typeof import("zlib");
type NodeFetchModule = typeof import("node-fetch");
type NodeFetchResponse = Awaited<ReturnType<NodeFetchModule["default"]>>;

// Node's zlib, loaded at run time so that bundlers building the published es/ and lib/ files for the web never
// see a `zlib` import: process.getBuiltinModule (Node 20.16, 22.3), else the CommonJS module's own require.
/** @internal */
export function nodeZlib(nodeProcess: object, commonJsModule: Record<string, unknown> | undefined): Zlib | undefined {
	const getBuiltinModule = (nodeProcess as { getBuiltinModule?: (id: string) => unknown }).getBuiltinModule;
	if (typeof getBuiltinModule === "function") {
		return getBuiltinModule.call(nodeProcess, "zlib") as Zlib;
	}
	const load = commonJsModule?.[["req", "uire"].join("")];
	if (typeof load === "function") {
		try {
			return load.call(commonJsModule, "zlib") as Zlib;
		} catch (error) {
			return undefined;
		}
	}
	return undefined;
}

// node-fetch 2 decodes only the exact lowercase labels (`br`, `gzip`, `x-gzip`, `deflate`, `x-deflate`) and passes
// any other spelling (`Br`, `GZIP`) through still encoded. Content-codings are case-insensitive (RFC 9110), so such
// a body is decoded here, as node-fetch would have: gzip with its lenient flush, deflate zlib-wrapped or raw. A body
// that does not decode is passed through as received, as node-fetch 2 (and so 1.14.1) did with these labels.
function decodeIgnoringCodingCase(
	zlib: Zlib,
	fetchNode: NodeFetchModule,
	response: NodeFetchResponse,
	signal: AbortSignal | undefined
) {
	const label = response.headers.get("content-encoding");
	const coding = label?.toLowerCase() ?? "";
	const decodedByNodeFetch = ["br", "gzip", "x-gzip", "deflate", "x-deflate"];
	if (
		label === coding ||
		decodedByNodeFetch.indexOf(coding) === -1 ||
		response.status === 204 ||
		response.status === 304
	) {
		return response;
	}
	return response.buffer().then(
		(encoded) =>
			new Promise<NodeFetchResponse>((resolve, reject) => {
				const respond = (body: Buffer) => {
					// Cancelled while decoding: reject as node-fetch does for an abort during its own decode.
					if (signal?.aborted) {
						const error = new Error("The user aborted a request.");
						error.name = "AbortError";
						reject(error);
						return;
					}
					resolve(
						new fetchNode.Response(body, {
							url: response.url,
							status: response.status,
							statusText: response.statusText,
							headers: response.headers,
						})
					);
				};
				const done = (error: Error | null, decoded: Buffer) => respond(error ? encoded : decoded);
				const lenient = { flush: zlib.constants.Z_SYNC_FLUSH, finishFlush: zlib.constants.Z_SYNC_FLUSH };
				if (coding === "br") {
					zlib.brotliDecompress(encoded, done);
				} else if (coding === "gzip" || coding === "x-gzip") {
					// The lenient flush keeps a truncated body's prefix, but turns a body that is not gzip at all
					// into nothing; that one is passed through as received instead.
					zlib.gunzip(encoded, lenient, (error, decoded) => {
						if (error || decoded.length > 0) {
							done(error, decoded);
							return;
						}
						zlib.gunzip(encoded, (strictError) => done(strictError, decoded));
					});
				} else if ((encoded[0] & 0x0f) === 0x08) {
					zlib.inflate(encoded, done);
				} else {
					zlib.inflateRaw(encoded, done);
				}
			})
	);
}

const impl = getFetchImplementation();

const exported =
	impl ??
	function () {
		throw new Error("No fetch implementation found. Please provide a fetch polyfill for your environment.");
	};

export default exported;
