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

// Node's own fetch is a function named `fetch` whose source loads Node's bundled undici: `lazyUndici()` on
// Node 18, `require('internal/deps/undici/undici')` from Node 20. Application code cannot require Node's
// `internal/` modules, so a polyfill, a wrapper (even one named after undici) or a native fetch does not match.
function isNodeBuiltinFetch(f: (...args: never[]) => unknown) {
	if (f.name !== "fetch") return false;
	const source = Function.prototype.toString.call(f);
	return /\blazyUndici\(\)\.fetch\(/.test(source) || source.indexOf("'internal/deps/undici/undici'") !== -1;
}

const impl = getFetchImplementation();

const exported =
	impl ??
	function () {
		throw new Error("No fetch implementation found. Please provide a fetch polyfill for your environment.");
	};

export default exported;
