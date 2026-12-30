import { AbortController as SDKAbortController } from "../abort";
import Client from "../client";
import SDK from "../sdk";
import { ContextPublisher } from "../publisher";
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
const makeContext = async (
	units = { user: "one" },
	eventLogger = jest.fn(),
	publisher = undefined,
	client = undefined
) => {
	const sdk = new SDK({
		endpoint: "https://example.invalid",
		application: "test",
		environment: "test",
		apiKey: "test",
		retries: 0,
		client,
		eventLogger,
	});
	const context = sdk.createContextWith({ units }, { experiments: [] }, { publishDelay: -1, publisher });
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

it("matches UTF-8 encoding across every UTF-16 code unit beside a multibyte character", () => {
	for (let start = 0; start < 65536; start += 256) {
		let value = "";
		for (let i = start; i < start + 256; i++) value += `${String.fromCharCode(i)}é`;
		const json = JSON.stringify(value);
		expect(publishBytes(json)).toBe(Buffer.byteLength(json));
	}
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

it("retains a goal when its serializer cancels the publish before fetch", async () => {
	const controller = new SDKAbortController();
	const context = await makeContext();
	context.track("a", {
		cart: {
			toJSON() {
				controller.abort();
				return [1];
			},
		},
	});
	await expect(context.publish({ signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
	expect(transport).not.toHaveBeenCalled();
	expect(context.pending()).toBe(1);
	await context.publish();
	expect(names()).toEqual([["a"]]);
	expect(context.pending()).toBe(0);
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

it("passes repeatedly rejected goals on the next flush, including arrivals during publish", async () => {
	const context = await makeContext();
	const accepted = [];
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body).goals.map((goal) => goal.name);
		if (batch.some((goalName) => goalName.startsWith("bad"))) return response(413);
		accepted.push(...batch);
		return response(200);
	});
	for (const goalName of ["bad1", "bad2", "good1", "good2"]) context.track(goalName);
	const first = context.publish();
	context.track("new");
	await expect(first).rejects.toMatchObject({ status: 413 });
	expect(context.pending()).toBe(5);
	await expect(context.finalize()).rejects.toMatchObject({ status: 413 });
	expect(accepted).toEqual(["good1", "good2", "new"]);
	expect(context.pending()).toBe(2);
	expect(context.isFinalized()).toBe(false);
	context.track("later");
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(accepted).toEqual(["good1", "good2", "new", "later"]);
	transport.mockResolvedValue(response(200));
	await context.finalize();
	expect(names().pop()).toEqual(["bad1", "bad2"]);
	expect(context.pending()).toBe(0);
});

it("resumes across rejected exposures and goals without losing the retry position on a 401", async () => {
	const request = {
		units: [{}],
		exposures: [{ id: 1 }, { id: 2 }],
		goals: [{ name: "bad1" }, { name: "bad2" }, { name: "good" }],
	};
	const deferred = { exposures: 0, goals: 0 };
	const accepted = jest.fn();
	const send = async (batch) => {
		if (batch.exposures || batch.goals.some((goal) => goal.name !== "good")) throw tooLarge("413");
	};
	await expect(publishBatches(request, send, accepted, deferred)).rejects.toMatchObject({ status: 413 });
	await expect(
		publishBatches(request, jest.fn().mockRejectedValue(new Error("401")), accepted, deferred)
	).rejects.toThrow("401");
	await expect(publishBatches(request, send, accepted, deferred)).rejects.toMatchObject({ status: 413 });
	await expect(publishBatches(request, send, accepted, deferred)).rejects.toMatchObject({ status: 413 });
	expect(accepted).toHaveBeenCalledTimes(1);
	expect(accepted).toHaveBeenCalledWith(expect.objectContaining({ goals: [{ name: "good" }] }), 4, 5);
});

it("bounds remote splitting even if every singleton is accepted", async () => {
	const context = await makeContext();
	for (let i = 0; i < 256; i++) context.track(String(i));
	transport.mockImplementation(async (_, options) => response(JSON.parse(options.body).goals.length > 1 ? 413 : 200));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(transport).toHaveBeenCalledTimes(33);
	const accepted = names()
		.filter((batch) => batch.length === 1)
		.flat();
	expect(accepted.length).toBeGreaterThan(0);
	expect(context.pending()).toBe(256 - accepted.length);
	transport.mockResolvedValue(response(200));
	await context.finalize();
	expect(accepted.concat(names().pop())).toEqual(Array.from({ length: 256 }, (_, i) => String(i)));
});

it("does not resend an acknowledged PUT when there is no JSON response", async () => {
	const context = await makeContext();
	transport.mockResolvedValue({
		ok: true,
		status: 204,
		json: async () => {
			throw new SyntaxError("empty");
		},
	});
	context.track("once");
	await context.publish();
	await context.finalize();
	expect(names()).toEqual([["once"]]);
	expect(context.pending()).toBe(0);
});

it("queues a goal before the goal observer finalizes", async () => {
	let closing;
	const context = await makeContext(undefined, (c, eventName) => {
		if (eventName === "goal") closing = c.finalize();
	});
	context.track("last");
	await closing;
	expect(context.isFinalized()).toBe(true);
	expect(context.pending()).toBe(0);
	expect(names()).toEqual([["last"]]);
});

it("allows a delegating publisher to use the full collector limit", async () => {
	class Delegate extends ContextPublisher {
		publish(...args) {
			return super.publish(...args);
		}
	}
	const context = await makeContext(undefined, undefined, new Delegate());
	context.track("a", { value: "x".repeat(9 * mib) });
	context.track("b");
	await context.finalize();
	expect(names()).toEqual([["a", "b"]]);
	expect(context.pending()).toBe(0);
});

it("does not queue a goal if capturing its properties finalizes the context", async () => {
	const context = await makeContext();
	let closing;
	expect(() =>
		context.track("late", {
			get value() {
				closing = context.finalize();
				return "late";
			},
		})
	).toThrow();
	await closing;
	expect(context.pending()).toBe(0);
	expect(context.isFinalized()).toBe(true);
});

it("resumes full batches once a rejected event is isolated", async () => {
	const context = await makeContext();
	for (let i = 0; i < 128; i++) context.track(String(i));
	transport.mockImplementation(async (_, options) =>
		response(JSON.parse(options.body).goals[0].name === "0" ? 413 : 200)
	);
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(context.pending()).toBe(1);
	expect(names().pop()).toHaveLength(64);
});

it("bounds alternating rejections and drains all deliverable goals across publishes", async () => {
	const context = await makeContext();
	const delivered = [];
	for (let i = 0; i < 1000; i++) context.track(String(i));
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body).goals.map((goal) => Number(goal.name));
		if (batch.some((id) => id % 2 === 0)) return response(413);
		delivered.push(...batch);
		return response(200);
	});
	for (let round = 0; round < 200 && context.pending() > 500; round++) {
		transport.mockClear();
		await expect(context.publish()).rejects.toMatchObject({ status: 413 });
		expect(transport.mock.calls.length).toBeLessThanOrEqual(33);
		expect(context.pending()).toBe(1000 - delivered.length);
	}
	expect(delivered).toEqual(Array.from({ length: 500 }, (_, i) => 2 * i + 1));
	transport.mockClear().mockResolvedValue(response(200));
	await context.finalize();
	expect(
		names()
			.flat()
			.map(Number)
			.sort((a, b) => a - b)
	).toEqual(Array.from({ length: 500 }, (_, i) => 2 * i));
	expect(context.pending()).toBe(0);
});

it("keeps all deferred goals behind fresh arrivals and rotates interrupted retries", async () => {
	const context = await makeContext();
	const delivered = [];
	let recovered = false;
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body).goals.map((goal) => goal.name);
		if (
			batch.some(
				(goalName) => goalName.startsWith("bad") && (!recovered || goalName === "bad0" || goalName === "bad1")
			)
		) {
			return response(413);
		}
		delivered.push(...batch);
		return response(200);
	});
	for (let i = 0; i < 4; i++) {
		context.track(`bad${i}`);
		context.track(`good${i}`);
	}
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	context.track("fresh");
	recovered = true;
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(delivered).toEqual(["good0", "good1", "good2", "good3", "fresh", "bad2", "bad3"]);
	expect(context.pending()).toBe(2);
});

it("retries a recovered goal behind two permanently rejected exposures", async () => {
	const context = await makeContext();
	context.track("recover");
	transport.mockResolvedValue(response(413));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	context.treatment("first");
	context.treatment("second");
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	const accepted = [];
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body);
		if (batch.exposures) return response(413);
		accepted.push(...batch.goals.map((goal) => goal.name));
		return response(200);
	});
	for (let i = 0; i < 2; i++) {
		await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	}
	expect(accepted).toEqual(["recover"]);
	expect(context.pending()).toBe(2);
});

it.each([1, 5])("retries a goal that recovers in round %i under continuing rejections", async (recoverAt) => {
	const context = await makeContext();
	const delivered = [];
	let round = 0;
	context.track("recover");
	transport.mockResolvedValueOnce(response(413));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body).goals.map((goal) => goal.name);
		if (batch.some((goalName) => goalName.startsWith("bad") || (goalName === "recover" && round < recoverAt)))
			return response(413);
		delivered.push(...batch);
		return response(200);
	});
	for (let i = 1; i <= 6; i++) {
		round = i;
		transport.mockClear();
		for (const prefix of ["valid", "bad-a", "bad-b"]) context.track(prefix + i);
		await expect(context.publish()).rejects.toMatchObject({ status: 413 });
		expect(transport.mock.calls.length).toBeLessThanOrEqual(33);
	}
	expect(delivered.sort()).toEqual(["recover", "valid1", "valid2", "valid3", "valid4", "valid5", "valid6"]);
	expect(context.pending()).toBe(12);
});

it.each([1, 2])("retries deferred goals when rejected exposures arrive every %i publishes", async (period) => {
	const context = await makeContext();
	for (let i = 0; i < period; i++) context.track(`bad${i}`);
	context.track("recover");
	transport.mockResolvedValue(response(413));
	for (let i = 0; i < 2 * period - 1; i++) await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	const delivered = [];
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body);
		if (batch.exposures || batch.goals.some((g) => g.name.startsWith("bad"))) return response(413);
		delivered.push(...batch.goals.map((g) => g.name));
		return response(200);
	});
	for (let i = 0; i < 12; i++) {
		if (i % period === 0) {
			for (let j = 0; j < period; j++) context.treatment(`experiment-${i}-${j}`);
		}
		await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	}
	expect(delivered).toEqual(["recover"]);
	expect(context.pending()).toBe(12 + period);
});

it("keeps the original wire values when sizing and splitting a batch", async () => {
	const context = await makeContext();
	const value = jest.fn().mockReturnValueOnce("a").mockReturnValueOnce("b").mockReturnValue("changed");
	for (const goal of ["one", "two"]) context.track(goal, { value: { toJSON: value } });
	transport.mockResolvedValueOnce(response(413));
	await context.finalize();
	expect(value).toHaveBeenCalledTimes(2);
	expect(bodies().map((body) => body.goals.map((goal) => goal.properties.value))).toEqual([["a", "b"], ["a"], ["b"]]);
});

it("delivers fresh goals even if two more exposures are rejected on every publish", async () => {
	const context = await makeContext();
	const delivered = [];
	transport.mockImplementation(async (_, options) => {
		const batch = JSON.parse(options.body);
		if (batch.exposures) return response(413);
		delivered.push(...batch.goals.map((goal) => goal.name));
		return response(200);
	});
	for (let i = 0; i < 6; i++) {
		context.treatment(`first-${i}`);
		context.treatment(`second-${i}`);
		context.track(`goal-${i}`);
		await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	}
	expect(delivered).toEqual(["goal-0", "goal-1", "goal-2", "goal-3", "goal-4", "goal-5"]);
	expect(context.pending()).toBe(12);
});

it("keeps original property types for unsplit publish notifications", async () => {
	const accepted = [];
	const context = await makeContext(undefined, (_, eventName, data) => {
		if (eventName === "publish") accepted.push(data);
	});
	const date = new Date(123);
	context.attribute("account", { date });
	for (const goalName of ["first", "second"]) context.track(goalName, { date });
	await context.finalize();
	expect(accepted).toHaveLength(1);
	expect(accepted[0].attributes[0].value.date).toBe(date);
	expect(accepted[0].goals[1].properties.date).toBe(date);
});

it("preserves original property types for custom clients", async () => {
	const client = { getEnvironment: () => "dev", publish: jest.fn().mockResolvedValue(undefined) };
	const context = await makeContext(undefined, undefined, undefined, client);
	const date = new Date(123);
	context.track("a", { date });
	context.track("b");
	await context.finalize();
	expect(client.publish.mock.calls[0][0].goals[0].properties.date).toBe(date);
});

it("waits for the active publish when a property finalizes during serialization", async () => {
	const context = await makeContext();
	let closing;
	context.track("first", {
		value: {
			toJSON() {
				if (!closing) closing = context.finalize();
				return 5;
			},
		},
	});
	context.track("second");
	transport.mockResolvedValue(response(401));
	const publishing = context.publish();
	await Promise.all([expect(publishing).rejects.toThrow("401"), expect(closing).rejects.toThrow("401")]);
	expect(context.isFinalized()).toBe(false);
	expect(context.pending()).toBe(2);
	transport.mockResolvedValue(response(200));
	await context.finalize();
	expect(names()).toEqual([
		["first", "second"],
		["first", "second"],
		["first", "second"],
	]);
	expect(context.isFinalized()).toBe(true);
	expect(context.pending()).toBe(0);
});

it("captures nested goal properties in later batches before publish returns", async () => {
	const context = await makeContext({ session: "s", user: "u" });
	for (let i = 0; i < 4500; i++) context.track(String(i));
	const cart = { quantity: 1 };
	const price = jest.fn(() => cart.quantity * 5);
	context.track("cart", { cart, price: { toJSON: price } });
	const sent = context.publish();
	cart.quantity = 99;
	await sent;
	expect(price).toHaveBeenCalledTimes(1);
	expect(price).toHaveBeenCalledWith("price");
	expect(bodies()[1].goals[0].properties).toEqual({ cart: { quantity: 1 }, price: 5 });
});

it("preserves original property types when a client overrides put", async () => {
	const client = new Client({
		endpoint: "https://example.invalid",
		application: "test",
		environment: "test",
		apiKey: "test",
	});
	client.put = jest.fn().mockResolvedValue(undefined);
	const context = await makeContext(undefined, undefined, undefined, client);
	const date = new Date(123);
	context.track("a", { date });
	context.track("b");
	await context.finalize();
	expect(client.put.mock.calls[0][0].body.goals[0].properties.date).toBe(date);
});

it("captures a lone rejected goal and its attributes when the retry starts", async () => {
	const context = await makeContext();
	const cart = { quantity: 1 };
	const price = jest.fn(() => cart.quantity * 5);
	context.attribute("current", cart);
	context.track("cart", { cart, price: { toJSON: price } });
	transport.mockResolvedValueOnce(response(413));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	expect(context.pending()).toBe(1);
	cart.quantity = 2;
	const sent = context.publish();
	cart.quantity = 99;
	await sent;
	expect(price).toHaveBeenCalledTimes(2);
	expect(bodies().map((body) => body.goals[0].properties)).toEqual([
		{ cart: { quantity: 1 }, price: 5 },
		{ cart: { quantity: 2 }, price: 10 },
	]);
	expect(bodies()[1].attributes).toContainEqual(expect.objectContaining({ name: "current", value: { quantity: 2 } }));
	expect(context.pending()).toBe(0);
});

it.each(["publish", "put", "request", "publisher"])(
	"hands the whole unencoded snapshot to custom %s",
	async (method) => {
		const client = new Client({
			endpoint: "https://example.invalid",
			application: "test",
			environment: "test",
			apiKey: "test",
		});
		const handoff = jest.fn().mockResolvedValue(undefined);
		if (method !== "publisher") client[method] = handoff;
		const publisher = method === "publisher" ? { publish: handoff } : undefined;
		const context = await makeContext(undefined, undefined, publisher, client);
		const order = global.BigInt("9007199254740993");
		const date = new Date(123);
		const toJSON = jest.fn(() => "should not run");
		context.attribute("account", { order });
		context.track("first", { date, custom: { toJSON }, order });
		context.track("second", { order });
		await context.finalize();
		expect(handoff).toHaveBeenCalledTimes(1);
		const [params] = handoff.mock.calls[0];
		const body = params.body || params;
		expect(body.goals.map((g) => g.name)).toEqual(["first", "second"]);
		expect(body.goals[0].properties.date).toBe(date);
		expect(body.goals[1].properties.order).toBe(order);
		expect(body.attributes[0].value.order).toBe(order);
		expect(toJSON).not.toHaveBeenCalled();
		expect(context.pending()).toBe(0);
	}
);

it("propagates cancellation while reading the 413 response", async () => {
	const controller = new SDKAbortController();
	const context = await makeContext();
	context.track("waiting");
	transport.mockResolvedValueOnce({
		...response(413),
		text: async () => {
			controller.abort();
			throw new Error("cancelled");
		},
	});
	await expect(context.publish({ signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
	expect(transport).toHaveBeenCalledTimes(1);
	expect(context.pending()).toBe(1);
	await context.finalize();
	expect(context.pending()).toBe(0);
});

it("gives a waiting goal a turn while fresh exposures replenish a singleton-only collector", async () => {
	const context = await makeContext();
	const delivered = [];
	let next = 0;
	transport.mockImplementation(async (_, options) => {
		const { exposures = [], goals = [] } = JSON.parse(options.body);
		if (exposures.length + goals.length > 1) return response(413);
		delivered.push((exposures[0] || goals[0]).name);
		return response(200);
	});
	for (let i = 0; i < 63; i++) context.treatment(`exp-${next++}`);
	context.track("waiting");
	for (let i = 0; i < 5; i++) {
		const before = delivered.length;
		transport.mockClear();
		await expect(context.publish()).rejects.toMatchObject({ status: 413 });
		expect(transport.mock.calls.length).toBeLessThanOrEqual(33);
		for (let j = before; j < delivered.length; j++) context.treatment(`exp-${next++}`);
		expect(context.pending()).toBe(64);
	}
	expect(delivered.filter((goalName) => goalName === "waiting")).toEqual(["waiting"]);
	expect(new Set(delivered).size).toBe(delivered.length);
});

it("clears deferred positions after a custom client accepts a rejected queue", async () => {
	const client = new Client({
		endpoint: "https://example.invalid",
		application: "test",
		environment: "test",
		apiKey: "test",
		retries: 0,
	});
	const context = await makeContext(undefined, undefined, undefined, client);
	context.track("rejected");
	transport.mockResolvedValueOnce(response(413));
	await expect(context.publish()).rejects.toMatchObject({ status: 413 });
	client.put = jest.fn().mockResolvedValue(undefined);
	await context.publish();
	delete client.put;
	context.track("one");
	context.track("two");
	await context.finalize();
	expect(names()).toEqual([["rejected"], ["one", "two"]]);
});
