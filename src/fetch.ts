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
			decodesBrotli = hasNodeBrotli() && isNodeBuiltinFetch(globalFetch);
			return globalFetch.bind(globalObj);
		}
		decodesBrotli = hasNodeBrotli();
		return function (url: string, opts: Record<string, unknown>) {
			return new Promise((resolve, reject) => {
				import("node-fetch")
					.then((fetchNode) => {
						fetchNode.default(url.replace(/^\/\//g, "https://"), opts).then(resolve).catch(reject);
					})
					.catch(reject);
			});
		};
	}

	return undefined;
}

// True when the fetch picked below is known to decode br and gzip on a Node with Brotli: the bundled node-fetch
// fallback, or Node's own fetch (undici). The client then requests br on the context GET. False for any other
// fetch (browsers, workers, React Native, Bun, Deno, or a global fetch the application installed or wrapped),
// which keeps choosing its own Accept-Encoding.
/** @internal */
export let decodesBrotli = false;

function hasNodeBrotli() {
	return typeof process !== "undefined" && !!process.versions?.node && !!process.versions.brotli;
}

// Node's own fetch is a JavaScript wrapper around its bundled undici (`lazyUndici()` on Node 18, `undici` from
// Node 20), unlike a polyfill, a native fetch (Bun, Deno) or an instrumentation wrapper.
function isNodeBuiltinFetch(f: unknown) {
	return /undici/i.test(Function.prototype.toString.call(f));
}

const impl = getFetchImplementation();

const exported =
	impl ??
	function () {
		throw new Error("No fetch implementation found. Please provide a fetch polyfill for your environment.");
	};

export default exported;
