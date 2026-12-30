import { AbortController as SDKAbortController } from "../abort";
import SDK from "../sdk";
import transport from "../fetch";
import { publishBytes, publishBatches, tooLarge } from "../publish-batches";

jest.mock("../fetch");

const mib = 1024 * 1024;
const response = (code) => ({
	status: code,
	ok: code === 200,
	text: async () => String(code),
	json: async () => ({ ok: true }),
});
const bodies = () => transport.mock.calls.map(([, options]) => JSON.parse(options.body));
const names = () => bodies().map((body) => body.goals.map((goal) => goal.name));
const makeContext = async (units = { user: "one" }, eventLogger = jest.fn()) => {
	const sdk = new SDK({
		endpoint: "https://example.invalid",
		application: "test",
		environment: "test",
		apiKey: "test",
		retries: 0,
		eventLogger,
	});
	const context = sdk.createContextWith({ units }, { experiments: [] }, { publishDelay: -1 });
	await context.ready();
	return context;
};

beforeEach(() => {
	transport.mockReset().mockResolvedValue(response(200));
	jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => jest.restoreAllMocks());

it("counts UTF-8 bytes including escape sequences and surrogate pairs", () => {
	const json = JSON.stringify({ value: '𝄞é中\n\\"\ud800' });
	expect(publishBytes(json)).toBe(Buffer.byteLength(json));
});

it("drains a backlog after authorisation recovers using the actual encoded body", async () => {
	const context = await makeContext();
	const value = "😄".repeat(1200000);
	context.track("first", { value });
	transport.mockResolvedValueOnce(response(401));
	await expect(context.publish()).rejects.toThrow("401");
	context.track("second", { value });
	await context.publish();
	expect(names()).toEqual([["first"], ["first"], ["second"]]);
	for (const [, options] of transport.mock.calls) {
		expect(Buffer.byteLength(options.body)).toBeLessThanOrEqual(9 * mib);
		expect(options.keepalive).toBe(false);
	}
	expect(context.pending()).toBe(0);
});

it("bounds fan-out per unit even when goals are tiny", async () => {
	const context = await makeContext({ session: "s", user: "u" });
	for (let i = 0; i < 4501; i++) context.track(String(i));
	await context.finalize();
	expect(bodies().map((body) => body.goals.length)).toEqual([4500, 1]);
	expect(bodies()[1].goals[0].name).toBe("4500");
	expect(context.isFinalized()).toBe(true);
});

it("restores only unacknowledged chunks before concurrent arrivals", async () => {
	const events = [];
	const context = await makeContext(undefined, (_, eventName, data) => {
		if (eventName === "publish") events.push(data.goals.map((goal) => goal.name));
	});
	for (const goalName of ["a", "b", "c", "d"]) context.track(goalName);
	transport
		.mockResolvedValueOnce(response(413))
		.mockResolvedValueOnce(response(200))
		.mockResolvedValueOnce(response(502));
	const pending = context.publish();
	context.track("e");
	await expect(pending).rejects.toThrow("502");
	expect(context.pending()).toBe(3);
	await context.finalize();
	expect(names()).toEqual([
		["a", "b", "c", "d"],
		["a", "b"],
		["c", "d"],
		["c", "d", "e"],
	]);
	expect(events).toEqual([
		["a", "b"],
		["c", "d", "e"],
	]);
});

it("keeps an impossible event pending without blocking its neighbours", async () => {
	const context = await makeContext();
	context.track("a");
	context.track("large", { data: "x".repeat(10 * mib) });
	context.track("b");
	await expect(context.finalize()).rejects.toMatchObject({ status: 413 });
	expect(names()).toEqual([["a"], ["b"]]);
	expect(context.isFinalized()).toBe(false);
	expect(context.pending()).toBe(1);
});

it("allows a single event between the normal target and the collector limit", async () => {
	const context = await makeContext();
	context.track("large", { data: "x".repeat(9 * mib) });
	await context.publish();
	expect(transport).toHaveBeenCalledTimes(1);
	expect(context.pending()).toBe(0);
});

it("keeps the envelope across mixed exposure and goal splits", async () => {
	const envelope = {
		publishedAt: 123,
		hashed: true,
		units: [{ type: "id", uid: "u" }],
		attributes: [{ name: "flag", value: true, setAt: 1 }],
	};
	const request = { ...envelope, exposures: [{ id: 1 }], goals: [{ name: "a" }, { name: "b" }] };
	const send = jest.fn().mockRejectedValueOnce(tooLarge("413")).mockResolvedValue(undefined);
	await publishBatches(request, send, jest.fn());
	expect(send.mock.calls.map(([batch]) => batch)).toEqual([
		request,
		{ ...envelope, exposures: request.exposures, goals: [request.goals[0]] },
		{ ...envelope, goals: [request.goals[1]] },
	]);
});

it("bounds attempts when the endpoint rejects even single events", async () => {
	const context = await makeContext();
	for (let i = 0; i < 64; i++) context.track(String(i));
	transport.mockResolvedValue(response(413));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(transport).toHaveBeenCalledTimes(8);
	expect(context.pending()).toBe(64);
});

it("stops before the next chunk if an observer cancels the publish", async () => {
	const controller = new SDKAbortController();
	const context = await makeContext(undefined, (_, eventName) => {
		if (eventName === "publish") controller.abort();
	});
	context.track("a");
	context.track("b");
	transport.mockResolvedValueOnce(response(413));
	await expect(context.publish({ signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
	expect(names()).toEqual([["a", "b"], ["a"]]);
	expect(context.pending()).toBe(1);
	await context.publish();
	expect(names()[2]).toEqual(["b"]);
});

it("retains everything when shared attributes alone are too large", async () => {
	const context = await makeContext();
	context.attribute("data", "x".repeat(10 * mib));
	context.track("a");
	context.track("b");
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(transport).not.toHaveBeenCalled();
	expect(context.pending()).toBe(2);
});

it("reuses a smaller batch size instead of repeatedly hitting the same collector cap", async () => {
	const context = await makeContext();
	for (let i = 0; i < 16; i++) context.track(String(i));
	transport.mockImplementation(async (_, options) => response(JSON.parse(options.body).goals.length > 4 ? 413 : 200));
	await context.publish();
	expect(names().map((items) => items.length)).toEqual([16, 8, 4, 4, 4, 4]);
	expect(names().slice(2).flat()).toEqual(Array.from({ length: 16 }, (_, i) => String(i)));
	expect(context.pending()).toBe(0);
});

it("keeps an event rejected alone by the collector and delivers the following goal", async () => {
	const context = await makeContext();
	context.track("bad");
	context.track("good");
	transport.mockResolvedValueOnce(response(413)).mockResolvedValueOnce(response(413));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(context.pending()).toBe(1);
	await context.publish();
	expect(names()).toEqual([["bad", "good"], ["bad"], ["good"], ["bad"]]);
});
