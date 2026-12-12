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
		if ((globalObj as { fetch?: typeof fetch }).fetch) {
			return (globalObj as { fetch: typeof fetch }).fetch.bind(globalObj);
		}
		usesNodeFetchFallback = true;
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

// Set when getFetchImplementation() picks the bundled node-fetch because the runtime has no global fetch.
export let usesNodeFetchFallback = false;

const impl = getFetchImplementation();

const exported =
	impl ??
	function () {
		throw new Error("No fetch implementation found. Please provide a fetch polyfill for your environment.");
	};

export default exported;
