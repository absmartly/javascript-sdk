/* eslint-disable @typescript-eslint/no-var-requires */
// Customers bundle the published es/ and lib/ files for the browser themselves. webpack 5 no longer polyfills
// Node core modules, so a Node-only import such as `zlib` reachable from either entry fails their build.
const fs = require("fs");
const os = require("os");
const path = require("path");
const webpack = require("webpack");

const root = path.resolve(__dirname, "..");
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "absmartly-web-bundle-"));

function bundle(entry) {
	return new Promise((resolve, reject) => {
		webpack(
			{
				mode: "production",
				target: "web",
				entry: path.join(root, entry),
				output: { path: outDir, filename: `${entry.replace(/\W/g, "_")}.js` },
				performance: { hints: false },
			},
			(error, stats) => {
				if (error) return reject(error);
				if (stats.hasErrors()) {
					return reject(new Error(`${entry}:\n${stats.toString({ all: false, errors: true })}`));
				}
				return resolve();
			}
		);
	});
}

Promise.all(["es/index.js", "lib/index.js"].map(bundle))
	.then(() => console.log("es/ and lib/ bundle for the web"))
	.catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	})
	.finally(() => fs.rmSync(outDir, { recursive: true, force: true }));
