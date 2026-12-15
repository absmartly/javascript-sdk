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
			return globalFetch.bind(globalObj);
		}
		const zlib = isNode()
			? nodeZlib(process, typeof module !== "undefined" ? (module as unknown as Record<string, unknown>) : undefined)
			: undefined;
		return function (url: string, opts: Record<string, unknown>) {
			return import("node-fetch").then((fetchNode) =>
				fetchNode
					.default(url.replace(/^\/\//g, "https://"), opts)
					.then((response) =>
						zlib && String(opts?.method).toUpperCase() !== "HEAD"
							? decodeIgnoringCodingCase(zlib, fetchNode, response)
							: response
					)
			);
		};
	}

	return undefined;
}

// Bun and Deno report a Node version too, but their node-fetch shims decode content-codings themselves.
function isNode() {
	if (typeof process === "undefined" || !process.versions?.node) return false;
	return !process.versions.bun && !(typeof globalThis !== "undefined" && "Deno" in globalThis);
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

const DECODED_BY_NODE_FETCH = ["br", "gzip", "x-gzip", "deflate", "x-deflate"];

// node-fetch 2 decodes only the exact lowercase labels (`br`, `gzip`, `x-gzip`, `deflate`, `x-deflate`) and passes
// any other spelling (`Br`, `GZIP`) through still encoded. Content-codings are case-insensitive (RFC 9110), so such
// a body is decoded here, as node-fetch would have: gzip with its lenient flush, deflate zlib-wrapped or raw. A body
// that does not decode is passed through as received, as node-fetch 2 (and so 1.14.1) did with these labels.
// The whole reply has arrived by then, so a later abort no longer applies, as with node-fetch's own decoding.
/** @internal */
export function decodeIgnoringCodingCase(zlib: Zlib, fetchNode: NodeFetchModule, response: NodeFetchResponse) {
	const label = response.headers.get("content-encoding");
	const coding = label?.toLowerCase() ?? "";
	if (
		label === coding ||
		DECODED_BY_NODE_FETCH.indexOf(coding) === -1 ||
		(coding === "br" && typeof zlib.brotliDecompress !== "function") ||
		response.status === 204 ||
		response.status === 304
	) {
		return response;
	}
	return response.buffer().then(
		(encoded) =>
			new Promise<NodeFetchResponse>((resolve) => {
				const done = (error: Error | null, decoded: Buffer) =>
					resolve(
						new fetchNode.Response(error ? encoded : decoded, {
							url: response.url,
							status: response.status,
							statusText: response.statusText,
							headers: response.headers,
						})
					);
				if (coding === "br") {
					zlib.brotliDecompress(encoded, done);
				} else if (coding === "gzip" || coding === "x-gzip") {
					// zlib.constants arrived in Node 7; Node 6 has the same flush flag on zlib itself.
					const syncFlush = (zlib.constants ?? (zlib as unknown as { Z_SYNC_FLUSH: number })).Z_SYNC_FLUSH;
					const lenient = { flush: syncFlush, finishFlush: syncFlush };
					// The lenient flush keeps a truncated body's prefix, but turns a body that is not gzip at all
					// into nothing; that one is passed through as received instead.
					zlib.gunzip(encoded, lenient, (error, decoded) => {
						if (error || decoded.length > 0) {
							done(error, decoded);
							return;
						}
						zlib.gunzip(encoded, (strictError) => done(strictError, decoded));
					});
				} else {
					// Deflate is zlib-wrapped or raw; the first byte guesses which (as node-fetch does), and the other
					// is tried if that fails, since a raw stream can start with the same byte.
					const [first, second] =
						(encoded[0] & 0x0f) === 0x08 ? [zlib.inflate, zlib.inflateRaw] : [zlib.inflateRaw, zlib.inflate];
					first(encoded, (error, decoded) => (error ? second(encoded, done) : done(null, decoded)));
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
