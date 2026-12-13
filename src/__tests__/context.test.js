import Client from "../client";
import SDK from "../sdk";
import Context from "../context";
import { hashUnit } from "../utils";
import clone from "rfdc/default";
import { ContextPublisher } from "../publisher";
import { ContextDataProvider } from "../provider";
import { SDK_VERSION } from "../version";

jest.mock("../client");
jest.mock("../sdk");
jest.mock("../provider");
jest.mock("../publisher");

describe("Context", () => {
	const contextParams = {
		units: {
			session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec",
			user_id: 12317303,
		},
	};

	const publishUnits = Object.entries(contextParams.units).map((x) => ({ type: x[0], uid: hashUnit(x[1]) }));

	const units = {
		session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec",
		user_id: "123456789",
		email: "bleh@absmartly.com",
	};

	const getContextResponse = {
		experiments: [
			{
				id: 1,
				name: "exp_test_ab",
				iteration: 1,
				unitType: "session_id",
				seedHi: 3603515,
				seedLo: 233373850,
				split: [0.5, 0.5],
				trafficSeedHi: 449867249,
				trafficSeedLo: 455443629,
				trafficSplit: [0.0, 1.0],
				fullOnVariant: 0,
				applications: [
					{
						name: "website",
					},
				],
				variants: [
					{
						name: "A",
						config: null,
					},
					{
						name: "B",
						config: '{"banner.border":1,"banner.size":"large"}',
					},
				],
				audience: null,
				customFieldValues: null,
			},
			{
				id: 2,
				name: "exp_test_abc",
				iteration: 1,
				unitType: "session_id",
				seedHi: 55006150,
				seedLo: 47189152,
				split: [0.34, 0.33, 0.33],
				trafficSeedHi: 705671872,
				trafficSeedLo: 212903484,
				trafficSplit: [0.0, 1.0],
				fullOnVariant: 0,
				applications: [
					{
						name: "website",
					},
				],
				variants: [
					{
						name: "A",
						config: null,
					},
					{
						name: "B",
						config: '{"button.color":"blue"}',
					},
					{
						name: "C",
						config: '{"button.color":"red"}',
					},
				],
				audience: "",
				customFieldValues: [
					{
						name: "country",
						value: "US,PT,ES,DE,FR",
						type: "string",
					},
					{
						name: "json_object",
						value: '{"123":1,"456":0}',
						type: "json",
					},
					{
						name: "json_array",
						value: '["hello", "world"]',
						type: "json",
					},
					{
						name: "json_number",
						value: "123",
						type: "json",
					},
					{
						name: "json_string",
						value: '"hello"',
						type: "json",
					},
					{
						name: "json_boolean",
						value: "true",
						type: "json",
					},
					{
						name: "json_null",
						value: "null",
						type: "json",
					},
					{
						name: "json_invalid",
						value: "invalid",
						type: "json",
					},
				],
			},
			{
				id: 3,
				name: "exp_test_not_eligible",
				iteration: 1,
				unitType: "user_id",
				seedHi: 503266407,
				seedLo: 144942754,
				split: [0.34, 0.33, 0.33],
				trafficSeedHi: 87768905,
				trafficSeedLo: 511357582,
				trafficSplit: [0.99, 0.01],
				fullOnVariant: 0,
				applications: [
					{
						name: "website",
					},
				],
				variants: [
					{
						name: "A",
						config: null,
					},
					{
						name: "B",
						config: '{"card.width":"80%"}',
					},
					{
						name: "C",
						config: '{"card.width":"75%"}',
					},
				],
				audience: "",
				customFieldValues: null,
			},
			{
				id: 4,
				name: "exp_test_fullon",
				iteration: 1,
				unitType: "session_id",
				seedHi: 856061641,
				seedLo: 990838475,
				split: [0.25, 0.25, 0.25, 0.25],
				trafficSeedHi: 360868579,
				trafficSeedLo: 330937933,
				trafficSplit: [0.0, 1.0],
				fullOnVariant: 2,
				applications: [
					{
						name: "website",
					},
				],
				variants: [
					{
						name: "A",
						config: null,
					},
					{
						name: "B",
						config: '{"submit.color":"red","submit.shape":"circle"}',
					},
					{
						name: "C",
						config: '{"submit.color":"blue","submit.shape":"rect"}',
					},
					{
						name: "D",
						config: '{"submit.color":"green","submit.shape":"square"}',
					},
				],
				audience: "",
				customFieldValues: null,
			},
			{
				id: 5,
				name: "exp_test_custom_fields",
				iteration: 1,
				unitType: "session_id",
				seedHi: 9372617,
				seedLo: 121364805,
				split: [0.5, 0.5],
				trafficSeedHi: 318746944,
				trafficSeedLo: 359812364,
				trafficSplit: [0.0, 1.0],
				fullOnVariant: 0,
				applications: [
					{
						name: "website",
					},
				],
				variants: [
					{
						name: "A",
						config: null,
					},
					{
						name: "B",
						config: '{"submit.size":"sm"}',
					},
				],
				audience: null,
				customFieldValues: [
					{
						name: "country",
						value: "US,PT,ES",
						type: "string",
					},
					{
						name: "languages",
						value: "en-US,en-GB,pt-PT,pt-BR,es-ES,es-MX",
						type: "string",
					},
					{
						name: "text_field",
						value: "hello text",
						type: "text",
					},
					{
						name: "string_field",
						value: "hello string",
						type: "string",
					},
					{
						name: "number_field",
						value: "123",
						type: "number",
					},
					{
						name: "boolean_field",
						value: "true",
						type: "boolean",
					},
					{
						name: "false_boolean_field",
						value: "false",
						type: "boolean",
					},
					{
						name: "invalid_type_field",
						value: "invalid",
						type: "invalid",
					},
				],
			},
		],
	};

	const refreshContextResponse = Object.assign({}, getContextResponse, {
		experiments: [
			{
				id: 6,
				name: "exp_test_new",
				iteration: 2,
				unitType: "session_id",
				seedHi: 934590467,
				seedLo: 714771373,
				split: [0.5, 0.5],
				trafficSeedHi: 940553836,
				trafficSeedLo: 270705624,
				trafficSplit: [0.0, 1.0],
				fullOnVariant: 1,
				applications: [
					{
						name: "website",
					},
				],
				variants: [
					{
						name: "A",
						config: null,
					},
					{
						name: "B",
						config: '{"show-modal":true}',
					},
				],
			},
		].concat(getContextResponse.experiments),
	});

	const audienceContextResponse = {
		...getContextResponse,
		experiments: getContextResponse.experiments.map((x) => {
			if (x.name === "exp_test_ab") {
				return {
					...x,
					audience: JSON.stringify({
						filter: [{ gte: [{ var: "age" }, { value: 20 }] }],
					}),
				};
			}
			return x;
		}),
	};

	const audienceStrictContextResponse = {
		...audienceContextResponse,
		experiments: audienceContextResponse.experiments.map((x) => {
			if (x.name === "exp_test_ab") {
				return {
					...x,
					audienceStrict: true,
					variants: x.variants.map((v) => {
						if (v.name === "A") {
							return { name: "A", config: '{"banner.size":"tiny"}' };
						}
						return v;
					}),
				};
			}
			return x;
		}),
	};

	const expectedVariants = {
		exp_test_ab: 1,
		exp_test_abc: 2,
		exp_test_not_eligible: 0,
		exp_test_fullon: 2,
		exp_test_new: 1,
		exp_test_custom_fields: 1,
	};

	const lowestIdConflictingKeyContextResponse = {
		...getContextResponse,
		experiments: getContextResponse.experiments.map((e) => {
			if (e.name === "exp_test_ab") {
				return {
					...e,
					id: 99,
					variants: e.variants.map((v, i) => {
						if (i === expectedVariants[e.name]) {
							return {
								...v,
								config: JSON.stringify({
									icon: "arrow",
								}),
							};
						}
						return v;
					}),
				};
			}
			if (e.name === "exp_test_abc") {
				return {
					...e,
					id: 1,
					variants: e.variants.map((v, i) => {
						if (i === expectedVariants[e.name]) {
							return {
								...v,
								config: JSON.stringify({ icon: "circle" }),
							};
						}
						return v;
					}),
				};
			}
			return e;
		}),
	};

	const disjointedContextResponse = {
		...getContextResponse,
		experiments: getContextResponse.experiments.map((exp) => {
			if (exp.name === "exp_test_ab") {
				return {
					...exp,
					audienceStrict: true,
					audience: JSON.stringify({
						filter: [{ gte: [{ var: "age" }, { value: 20 }] }],
					}),
					variants: exp.variants.map((v, i) => {
						if (i === expectedVariants[exp.name]) {
							return {
								...v,
								config: JSON.stringify({
									icon: "arrow",
								}),
							};
						}
						return v;
					}),
				};
			}
			if (exp.name === "exp_test_abc") {
				return {
					...exp,
					audienceStrict: true,
					audience: JSON.stringify({
						filter: [{ lt: [{ var: "age" }, { value: 20 }] }],
					}),
					variants: exp.variants.map((variant, i) => {
						if (i === expectedVariants[exp.name]) {
							return {
								...variant,
								config: JSON.stringify({
									icon: "circle",
								}),
							};
						}
						return variant;
					}),
				};
			}
			return exp;
		}),
	};

	const expectedVariables = {
		"banner.border": 1,
		"banner.size": "large",
		"button.color": "red",
		"submit.color": "blue",
		"submit.shape": "rect",
		"show-modal": true,
		"submit.size": "sm",
	};

	const variableExperiments = {
		"banner.border": ["exp_test_ab"],
		"banner.size": ["exp_test_ab"],
		"button.color": ["exp_test_abc"],
		"card.width": ["exp_test_not_eligible"],
		"submit.color": ["exp_test_fullon"],
		"submit.shape": ["exp_test_fullon"],
		"submit.size": ["exp_test_custom_fields"],
		"show-modal": ["exp_test_new"],
	};

	const sdk = new SDK();
	const client = new Client();
	const publisher = new ContextPublisher();
	const provider = new ContextDataProvider();

	sdk.getContextDataProvider.mockReturnValue(provider);
	sdk.getContextPublisher.mockReturnValue(publisher);
	sdk.getClient.mockReturnValue(client);
	sdk.getEventLogger.mockReturnValue(SDK.defaultEventLogger);

	client.getAgent.mockReturnValue("absmartly-javascript-sdk");
	client.getApplication.mockReturnValue({ name: "website", version: 0 });
	client.getEnvironment.mockReturnValue("production");

	const contextOptions = {
		publishDelay: -1,
		refreshPeriod: 0,
	};

	const timeOrigin = 1611141535729;

	beforeEach(() => {
		jest.spyOn(Date, "now").mockImplementation(() => timeOrigin);
	});

	describe("Context", () => {
		it("should be ready with data", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.isReady()).toEqual(true);
			expect(context.isFailed()).toEqual(false);

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);
				expect(context.data()).toStrictEqual(getContextResponse);
				expect(context.eventLogger()).toBe(SDK.defaultEventLogger);
				expect(context.provider()).toBe(provider);
				expect(context.publisher()).toBe(publisher);

				done();
			});
		});

		it("should use custom publisher, dataProvider and eventLogger", (done) => {
			const customPublisher = new ContextPublisher();
			const customDataProvider = new ContextDataProvider();
			const customEventLogger = jest.fn();

			const context = new Context(
				sdk,
				{
					...contextOptions,
					publisher: customPublisher,
					dataProvider: customDataProvider,
					eventLogger: customEventLogger,
				},
				contextParams,
				getContextResponse
			);
			expect(context.isReady()).toEqual(true);
			expect(context.isFailed()).toEqual(false);

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);
				expect(context.data()).toStrictEqual(getContextResponse);
				expect(context.eventLogger()).toBe(customEventLogger);
				expect(context.provider()).toBe(customDataProvider);
				expect(context.publisher()).toBe(customPublisher);

				done();
			});
		});

		it("should become ready and call handler", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);
				expect(context.data()).toStrictEqual(getContextResponse);
				expect(context.eventLogger()).toBe(SDK.defaultEventLogger);
				expect(context.provider()).toBe(provider);
				expect(context.publisher()).toBe(publisher);

				done();
			});
		});

		it("should become ready and failed, and call handler on failure", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.reject("bad request error text"));
			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);
				expect(context.isFailed()).toEqual(true);
				expect(context.data()).toStrictEqual({});
				expect(context.eventLogger()).toBe(SDK.defaultEventLogger);
				expect(context.provider()).toBe(provider);
				expect(context.publisher()).toBe(publisher);

				done();
			});
		});

		it("should call event logger on error", (done) => {
			SDK.defaultEventLogger.mockClear();

			const context = new Context(sdk, contextOptions, contextParams, Promise.reject("bad request error text"));
			context.ready().then(() => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "error", "bad request error text");

				done();
			});
		});

		it("should call event logger on success", (done) => {
			SDK.defaultEventLogger.mockClear();

			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			context.ready().then(() => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "ready", getContextResponse);

				done();
			});
		});

		it("should call event logger on pre-fetched experiment data", (done) => {
			SDK.defaultEventLogger.mockClear();

			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			context.ready().then(() => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "ready", getContextResponse);

				done();
			});
		});

		it("should throw when not ready", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);
			expect(context.isFinalized()).toEqual(false);

			expect(() => context.data()).toThrow();
			expect(() => context.treatment("test")).toThrow("ABsmartly Context is not yet ready.");
			expect(() => context.peek("test")).toThrow("ABsmartly Context is not yet ready.");
			expect(() => context.experiments()).toThrow("ABsmartly Context is not yet ready.");
			expect(() => context.variableKeys()).toThrow("ABsmartly Context is not yet ready.");
			expect(() => context.variableValue("a", 17)).toThrow("ABsmartly Context is not yet ready.");
			expect(() => context.peekVariableValue("a", 17)).toThrow("ABsmartly Context is not yet ready.");

			done();
		});

		it("should load experiment data", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.experiments()).toEqual(getContextResponse.experiments.map((x) => x.name));
			for (const experiment of getContextResponse.experiments) {
				expect(context.peek(experiment.name)).toEqual(expectedVariants[experiment.name]);
				expect(context.treatment(experiment.name)).toEqual(expectedVariants[experiment.name]);
			}
			expect(context.data()).toEqual(getContextResponse);

			done();
		});

		it("should start refresh timer after ready", (done) => {
			jest.useFakeTimers("legacy");
			jest.spyOn(global, "setInterval");

			const refreshPeriod = 1000;
			const context = new Context(
				sdk,
				Object.assign(contextOptions, { refreshPeriod }),
				contextParams,
				Promise.resolve(getContextResponse)
			);

			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);

			expect(setInterval).not.toHaveBeenCalled();

			context.ready().then(() => {
				expect(setInterval).toHaveBeenCalledTimes(1);
				expect(setInterval).toHaveBeenCalledWith(expect.anything(), refreshPeriod);
				setInterval.mockClear();

				jest.advanceTimersByTime(refreshPeriod - 1);

				expect(provider.getContextData).not.toHaveBeenCalled();

				const getContextPromise = Promise.resolve(refreshContextResponse);
				provider.getContextData.mockReturnValue(getContextPromise);

				jest.advanceTimersByTime(refreshPeriod);

				getContextPromise.then(() => {
					expect(setInterval).not.toHaveBeenCalled();
					expect(provider.getContextData).toHaveBeenCalledTimes(1);
					expect(provider.getContextData).toHaveBeenCalledWith(sdk, undefined);
					provider.getContextData.mockClear();

					// test another interval
					const nextGetContextPromise = Promise.resolve(refreshContextResponse);
					provider.getContextData.mockReturnValue(nextGetContextPromise);

					jest.advanceTimersByTime(refreshPeriod);
					nextGetContextPromise.then(() => {
						expect(setInterval).not.toHaveBeenCalled();
						expect(provider.getContextData).toHaveBeenCalledTimes(1);
						expect(provider.getContextData).toHaveBeenCalledWith(sdk, undefined);

						done();
					});
				});
			});
		});
	});

	describe("unit()", () => {
		it("should set a unit", (done) => {
			const context = new Context(sdk, contextOptions, { units: {} }, getContextResponse);

			context.units(units);

			for (const [key, value] of Object.entries(units)) {
				expect(context.getUnit(key)).toEqual(value);
			}

			expect(context.getUnits()).toEqual(units);

			done();
		});
		it("should throw on duplicate unit type set", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.isReady()).toEqual(true);

			expect(() => context.unit("session_id", "new_id")).toThrow();

			// should not throw if set to the same value
			expect(() => context.unit("session_id", "e791e240fcd3df7d238cfc285f475e8152fcc0ec")).not.toThrow();

			done();
		});

		it("should throw on invalid uid", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.isReady()).toEqual(true);

			expect(() => context.unit("session_id", "")).toThrow();
			expect(() => context.unit("session_id", null)).toThrow();
			expect(() => context.unit("session_id", undefined)).toThrow();
			expect(() => context.unit("session_id", true)).toThrow();
			expect(() => context.unit("session_id", {})).toThrow();
			expect(() => context.unit("session_id", [])).toThrow();

			done();
		});

		it("should be callable before ready()", (done) => {
			const context = new Context(sdk, contextOptions, {}, Promise.resolve(getContextResponse));

			context.units(contextParams.units);

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);

				context.treatment("exp_test_ab");

				publisher.publish.mockReturnValue(Promise.resolve());

				jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

				context.publish().then(() => {
					expect(publisher.publish).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledWith(
						{
							publishedAt: 1611141535829,
							units: publishUnits,
							hashed: true,

							exposures: [
								{
									id: 1,
									name: "exp_test_ab",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 1,
									assigned: true,
									eligible: true,
									overridden: false,
									fullOn: false,
									custom: false,
									audienceMismatch: false,
									ruleOverride: false,
								},
							],
						},
						sdk,
						context,
						undefined
					);

					done();
				});
			});
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.unit("test", "test")).toThrow(); // finalizing

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.unit("test", "test")).toThrow(); // finalizing
		});
	});

	describe("getAttribute()", () => {
		it("should get the last set attribute", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.attribute("attr1", "value1");
			context.attribute("attr1", "value2");

			expect(context.getAttribute("attr1")).toEqual("value2");

			done();
		});
	});

	describe("attribute()", () => {
		it("should set an attribute", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.attribute("attr1", "value1");
			context.attributes({
				attr2: "value2",
				attr3: 15,
			});

			expect(context.getAttribute("attr1")).toEqual("value1");
			expect(context.getAttributes()).toEqual({
				attr1: "value1",
				attr2: "value2",
				attr3: 15,
			});

			done();
		});

		it("should be callable before ready()", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);
			expect(context.isFinalized()).toEqual(false);

			context.attribute("attr1", "value1");
			context.attributes({
				attr2: "value2",
				attr3: 3,
			});

			expect(context.getAttribute("attr1")).toEqual("value1");
			expect(context.getAttributes()).toEqual({
				attr1: "value1",
				attr2: "value2",
				attr3: 3,
			});

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);

				context.treatment("exp_test_ab");

				publisher.publish.mockReturnValue(Promise.resolve());

				jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

				context.publish().then(() => {
					expect(publisher.publish).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledWith(
						{
							publishedAt: 1611141535829,
							units: publishUnits,
							hashed: true,

							exposures: [
								{
									id: 1,
									name: "exp_test_ab",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 1,
									assigned: true,
									eligible: true,
									overridden: false,
									fullOn: false,
									custom: false,
									audienceMismatch: false,
									ruleOverride: false,
								},
							],
							attributes: [
								{
									name: "attr1",
									setAt: 1611141535729,
									value: "value1",
								},
								{
									name: "attr2",
									setAt: 1611141535729,
									value: "value2",
								},
								{
									name: "attr3",
									setAt: 1611141535729,
									value: 3,
								},
							],
						},
						sdk,
						context,
						undefined
					);

					done();
				});
			});
		});
	});

	describe("refresh()", () => {
		it("should call client and load new data", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.refresh().then(() => {
				expect(provider.getContextData).toHaveBeenCalledTimes(1);
				expect(provider.getContextData).toHaveBeenCalledWith(sdk, undefined);

				expect(context.experiments()).toEqual(refreshContextResponse.experiments.map((x) => x.name));
				for (const experiment of refreshContextResponse.experiments) {
					expect(context.treatment(experiment.name)).toEqual(expectedVariants[experiment.name]);
				}
				expect(context.data()).toEqual(refreshContextResponse);

				done();
			});
		});

		it("should pass through request options", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.refresh({ timeout: 1234 }).then(() => {
				expect(provider.getContextData).toHaveBeenCalledTimes(1);
				expect(provider.getContextData).toHaveBeenCalledWith(sdk, { timeout: 1234 });

				expect(context.experiments()).toEqual(refreshContextResponse.experiments.map((x) => x.name));
				for (const experiment of refreshContextResponse.experiments) {
					expect(context.treatment(experiment.name)).toEqual(expectedVariants[experiment.name]);
				}
				expect(context.data()).toEqual(refreshContextResponse);

				done();
			});
		});

		it("should reject promise on error", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			provider.getContextData.mockReturnValueOnce(Promise.reject(new Error("test error")));

			context.refresh().catch((error) => {
				expect(error.message).toEqual("test error");
				done();
			});
		});

		it("should not re-queue exposures after refresh when not changed", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			for (const experiment of getContextResponse.experiments) {
				context.treatment(experiment.name);
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.refresh().then(() => {
				expect(context.pending()).toEqual(getContextResponse.experiments.length);

				expect(provider.getContextData).toHaveBeenCalledTimes(1);
				expect(provider.getContextData).toHaveBeenCalledWith(sdk, undefined);

				for (const experiment of getContextResponse.experiments) {
					context.treatment(experiment.name);
				}

				expect(context.pending()).toEqual(getContextResponse.experiments.length);

				for (const experiment of refreshContextResponse.experiments) {
					context.treatment(experiment.name);
				}

				expect(context.pending()).toEqual(refreshContextResponse.experiments.length);

				done();
			});
		});

		it("should not re-queue when not changed on audience mismatch", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.treatment("exp_test_ab")).toEqual(0);

			expect(context.pending()).toEqual(1);

			provider.getContextData.mockReturnValue(Promise.resolve(audienceStrictContextResponse));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_ab")).toEqual(0);

				expect(context.pending()).toEqual(1);

				done();
			});
		});

		it("should not re-queue when not changed with override", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			context.override("exp_test_ab", 3);
			expect(context.treatment("exp_test_ab")).toEqual(3);

			expect(context.pending()).toEqual(1);

			provider.getContextData.mockReturnValue(Promise.resolve(audienceStrictContextResponse));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_ab")).toEqual(3);

				expect(context.pending()).toEqual(1);

				done();
			});
		});

		it("should not call client publish when failed", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.reject("bad request error text"));

			context.ready().then(() => {
				context.refresh().then(() => {
					expect(provider.getContextData).not.toHaveBeenCalled();

					done();
				});
			});
		});

		it("should call event logger when failed", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			context.ready().then(() => {
				provider.getContextData.mockReturnValueOnce(Promise.reject(new Error("test error")));

				SDK.defaultEventLogger.mockClear();
				context.refresh().catch((error) => {
					expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
					expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "error", error);

					done();
				});
			});
		});

		it("should call event logger on success", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));

			provider.getContextData.mockReturnValueOnce(Promise.resolve(refreshContextResponse));

			context.ready().then(() => {
				SDK.defaultEventLogger.mockClear();
				context.refresh().then(() => {
					expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
					expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "refresh", refreshContextResponse);

					done();
				});
			});
		});

		it("should clear assignment cache for started experiment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.treatment("exp_test_new")).toEqual(0);
			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(2);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_new")).toEqual(expectedVariants["exp_test_new"]);
				expect(context.treatment("not_found")).toEqual(0);

				expect(context.pending()).toEqual(3);

				done();
			});
		});

		it("should clear assignment cache for stopped experiment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(2);

			const refreshWithStoppedExperiment = {
				...getContextResponse,
				experiments: getContextResponse.experiments.filter((x) => x.name !== "exp_test_abc"),
			};

			provider.getContextData.mockReturnValue(Promise.resolve(refreshWithStoppedExperiment));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_abc")).toEqual(0);
				expect(context.treatment("not_found")).toEqual(0);

				expect(context.pending()).toEqual(3);

				done();
			});
		});

		it("should clear assignment cache when experiment ID changes", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(2);

			const refreshWithChangedId = {
				...getContextResponse,
				experiments: getContextResponse.experiments.map((x) => {
					if (x.name === "exp_test_abc") {
						return {
							...x,
							id: 11,
							trafficSeedHi: 54870830,
							trafficSeedLo: 398724581,
							// Chosen so the resulting variant (1) differs from
							// expectedVariants["exp_test_abc"] (2): proves the cache was
							// actually recomputed with the new seed, not just re-serving a
							// stale cached assignment that happens to still be valid.
							seedHi: 1,
							seedLo: 3,
						};
					}
					return x;
				}),
			};

			provider.getContextData.mockReturnValue(Promise.resolve(refreshWithChangedId));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_abc")).toEqual(1);
				expect(context.treatment("not_found")).toEqual(0);

				expect(context.pending()).toEqual(3);

				done();
			});
		});

		it("should clear assignment cache when full-on changes", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(2);

			const refreshWithFullOn = {
				...getContextResponse,
				experiments: getContextResponse.experiments.map((x) => {
					if (x.name === "exp_test_abc") {
						return {
							...x,
							fullOnVariant: 1,
						};
					}
					return x;
				}),
			};

			provider.getContextData.mockReturnValue(Promise.resolve(refreshWithFullOn));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_abc")).toEqual(1);
				expect(context.treatment("not_found")).toEqual(0);

				expect(context.pending()).toEqual(3);

				done();
			});
		});

		it("should clear assignment cache when traffic split changes", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.treatment("exp_test_not_eligible")).toEqual(expectedVariants["exp_test_not_eligible"]);
			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(2);

			const refreshWithTrafficSplit = {
				...getContextResponse,
				experiments: getContextResponse.experiments.map((x) => {
					if (x.name === "exp_test_not_eligible") {
						return {
							...x,
							trafficSplit: [0.0, 1.0],
						};
					}
					return x;
				}),
			};

			provider.getContextData.mockReturnValue(Promise.resolve(refreshWithTrafficSplit));

			context.refresh().then(() => {
				expect(context.treatment("exp_test_not_eligible")).toEqual(2);
				expect(context.treatment("not_found")).toEqual(0);

				expect(context.pending()).toEqual(3);

				done();
			});
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.refresh()).toThrow();

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.refresh()).toThrow(); // finalizing
		});

		it("should keep overrides", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.override("not_found", 3);
			expect(context.peek("not_found")).toEqual(3);

			context.refresh().then(() => {
				expect(context.peek("not_found")).toEqual(3);

				done();
			});
		});

		it("should keep custom assignments", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.customAssignment("exp_test_ab", 3);

			expect(context.peek("exp_test_ab")).toEqual(3);

			context.refresh().then(() => {
				expect(context.peek("exp_test_ab")).toEqual(3);

				done();
			});
		});

		it("should pick up changes in experiment stopped", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experimentName = "exp_test_abc";

			expect(context.treatment(experimentName)).toEqual(expectedVariants[experimentName]);
			expect(context.pending()).toEqual(1);

			const stoppedRefreshContextResponse = clone(getContextResponse);
			stoppedRefreshContextResponse.experiments = stoppedRefreshContextResponse.experiments.filter(
				(x) => x.name !== experimentName
			);

			provider.getContextData.mockReturnValue(Promise.resolve(stoppedRefreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment(experimentName)).toEqual(0);
				expect(context.pending()).toEqual(2); // exposure before the change + exposure after stopped

				done();
			});
		});

		it("should pick up changes in experiment started", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experimentName = "exp_test_new";

			expect(context.treatment(experimentName)).toEqual(0);
			expect(context.pending()).toEqual(1);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment(experimentName)).toEqual(1);
				expect(context.pending()).toEqual(2); // exposure before the change + exposure after stopped

				done();
			});
		});

		it("should pick up changes in experiment fullon", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experimentName = "exp_test_abc";

			expect(context.treatment(experimentName)).toEqual(expectedVariants[experimentName]);
			expect(context.pending()).toEqual(1);

			const fullOnRefreshContextResponse = clone(getContextResponse);
			for (const experiment of fullOnRefreshContextResponse.experiments) {
				if (experiment.name === experimentName) {
					expect(experiment.fullOnVariant).toEqual(0);
					experiment.fullOnVariant = 1;
					expect(expectedVariants[experimentName]).not.toEqual(experiment.fullOnVariant);
				}
			}

			provider.getContextData.mockReturnValue(Promise.resolve(fullOnRefreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment(experimentName)).toEqual(1);
				expect(context.pending()).toEqual(2); // exposure before the change + exposure after fullon

				done();
			});
		});

		it("should pick up changes in experiment traffic split", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experimentName = "exp_test_not_eligible";

			expect(context.treatment(experimentName)).toEqual(expectedVariants[experimentName]);
			expect(context.pending()).toEqual(1);

			const scaledUpRefreshContextResponse = clone(getContextResponse);
			for (const experiment of scaledUpRefreshContextResponse.experiments) {
				if (experiment.name === experimentName) {
					experiment.trafficSplit = [0.0, 1.0];
				}
			}

			provider.getContextData.mockReturnValue(Promise.resolve(scaledUpRefreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment(experimentName)).toEqual(2);
				expect(context.pending()).toEqual(2); // exposure before the change + exposure after fullon

				done();
			});
		});

		it("should pick up changes in experiment iteration", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experimentName = "exp_test_abc";

			expect(context.treatment(experimentName)).toEqual(expectedVariants[experimentName]);
			expect(context.pending()).toEqual(1);

			const iteratedRefreshContextResponse = clone(getContextResponse);
			for (const experiment of iteratedRefreshContextResponse.experiments) {
				if (experiment.name === experimentName) {
					experiment.iteration = 2;
					experiment.trafficSeedHi = 54870830;
					experiment.trafficSeedHi = 398724581;
					experiment.seedHi = 77498863;
					experiment.seedHi = 34737352;
				}
			}

			provider.getContextData.mockReturnValue(Promise.resolve(iteratedRefreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment(experimentName)).toEqual(1);
				expect(context.pending()).toEqual(2); // exposure before the change + exposure after fullon

				done();
			});
		});

		it("should pick up changes in experiment id", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experimentName = "exp_test_abc";

			expect(context.treatment(experimentName)).toEqual(expectedVariants[experimentName]);
			expect(context.pending()).toEqual(1);

			const iteratedRefreshContextResponse = clone(getContextResponse);
			for (const experiment of iteratedRefreshContextResponse.experiments) {
				if (experiment.name === experimentName) {
					experiment.id = 11;
					experiment.trafficSeedHi = 54870830;
					experiment.trafficSeedHi = 398724581;
					experiment.seedHi = 77498863;
					experiment.seedHi = 34737352;
				}
			}

			provider.getContextData.mockReturnValue(Promise.resolve(iteratedRefreshContextResponse));

			context.refresh().then(() => {
				expect(context.treatment(experimentName)).toEqual(1);
				expect(context.pending()).toEqual(2); // exposure before the change + exposure after fullon

				done();
			});
		});
	});

	describe("peek()", () => {
		it("should not queue exposures", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				expect(context.peek(experiment.name)).toEqual(expectedVariants[experiment.name]);
			}

			expect(context.pending()).toEqual(0);

			done();
		});

		it("should return override variant", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				context.override(experiment.name, expectedVariants[experiment.name] + 11);
			}
			context.override("not_found", 3);

			for (const experiment of getContextResponse.experiments) {
				expect(context.peek(experiment.name)).toEqual(expectedVariants[experiment.name] + 11);
			}

			expect(context.peek("not_found")).toEqual(3);

			expect(context.pending()).toEqual(0);

			done();
		});

		it("should return assigned variant on audience mismatch in non-strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);

			expect(context.peek("exp_test_ab")).toEqual(1);

			done();
		});

		it("should return control variant on audience mismatch in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.peek("exp_test_ab")).toEqual(0);

			done();
		});

		it("should re-evaluate audience expression when attributes change in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// First peek call without matching attribute should return control (0)
			expect(context.peek("exp_test_ab")).toEqual(0);

			// Set attribute that matches the audience filter (age >= 20)
			context.attribute("age", 25);

			// Second peek call should re-evaluate and return assigned variant (1)
			expect(context.peek("exp_test_ab")).toEqual(1);

			// peek() should not queue exposures
			expect(context.pending()).toEqual(0);

			done();
		});

		it("should re-evaluate audience expression when attributes change in non-strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);

			// First peek call without matching attribute should return assigned variant (1)
			expect(context.peek("exp_test_ab")).toEqual(1);

			// Set attribute that matches the audience filter (age >= 20)
			context.attribute("age", 25);

			// Second peek call should re-evaluate and still return 1
			expect(context.peek("exp_test_ab")).toEqual(1);

			// peek() should not queue exposures
			expect(context.pending()).toEqual(0);

			done();
		});

		it("should not re-evaluate audience when no new attributes set", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// Set attribute first
			context.attribute("age", 15);

			// First peek call with non-matching attribute should return control (0)
			expect(context.peek("exp_test_ab")).toEqual(0);

			// Second peek call without adding new attributes should use cached assignment
			expect(context.peek("exp_test_ab")).toEqual(0);

			// peek() should not queue exposures
			expect(context.pending()).toEqual(0);

			done();
		});

		it("should throw when not ready", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);

			expect(() => context.peek("exp_test_ab")).toThrow("ABsmartly Context is not yet ready.");

			done();
		});

		it("should throw after finalize", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			context.finalize().then(() => {
				expect(() => context.peek("exp_test_ab")).toThrow("ABsmartly Context is finalized.");
				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.peek("exp_test_ab")).toThrow("ABsmartly Context is finalizing.");
		});
	});

	describe("treatment()", () => {
		it("should queue exposures", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				context.treatment(experiment.name);
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			for (const experiment of getContextResponse.experiments) {
				context.treatment(experiment.name);
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 2,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_abc",
								overridden: false,
								unit: "session_id",
								variant: 2,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 3,
								assigned: true,
								eligible: false,
								exposedAt: 1611141535729,
								name: "exp_test_not_eligible",
								overridden: false,
								unit: "user_id",
								variant: 0,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 4,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_fullon",
								overridden: false,
								unit: "session_id",
								variant: 2,
								fullOn: true,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 5,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_custom_fields",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should queue exposures after peek()", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				context.peek(experiment.name);
			}

			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				context.treatment(experiment.name);
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			done();
		});

		it("should queue exposures only once", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				context.treatment(experiment.name);
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			for (const experiment of getContextResponse.experiments) {
				context.treatment(experiment.name);
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			done();
		});

		it("should call event logger", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			for (const experiment of getContextResponse.experiments) {
				SDK.defaultEventLogger.mockClear();
				context.treatment(experiment.name);
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "exposure", {
					exposedAt: timeOrigin,
					eligible: experiment.name !== "exp_test_not_eligible",
					assigned: true,
					overridden: false,
					id: experiment.id,
					name: experiment.name,
					unit: experiment.unitType,
					variant: expectedVariants[experiment.name],
					fullOn: experiment.name === "exp_test_fullon",
					custom: false,
					audienceMismatch: false,
					ruleOverride: false,
				});
			}

			// check it calls logger only once
			for (const experiment of getContextResponse.experiments) {
				SDK.defaultEventLogger.mockClear();
				context.treatment(experiment.name);
				expect(SDK.defaultEventLogger).not.toHaveBeenCalled();
			}

			done();
		});

		it("should queue exposure with base variant on unknown/stopped experiment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 0,
								assigned: false,
								eligible: true,
								exposedAt: 1611141535729,
								name: "not_found",
								overridden: false,
								unit: null,
								variant: 0,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should queue exposure with audienceMatch true on audience match", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);
			context.attribute("age", 21);

			expect(context.treatment("exp_test_ab")).toEqual(1);

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						attributes: [
							{
								name: "age",
								setAt: 1611141535729,
								value: 21,
							},
						],
						exposures: [
							{
								id: 1,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should queue exposure with audienceMatch false on audience mismatch", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);

			expect(context.treatment("exp_test_ab")).toEqual(1);

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: true,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should queue exposure with audienceMatch false and control variant on audience mismatch in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.treatment("exp_test_ab")).toEqual(0);

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								assigned: false,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 0,
								fullOn: false,
								custom: false,
								audienceMismatch: true,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should not re-queue exposure on unknown experiment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.pending()).toEqual(0);

			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(1);

			expect(context.treatment("not_found")).toEqual(0);

			expect(context.pending()).toEqual(1);

			done();
		});

		it("should queue exposure with override variant", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			context.override("exp_test_ab", 5);
			context.override("not_found", 3);

			expect(context.treatment("exp_test_ab")).toEqual(5);
			expect(context.treatment("not_found")).toEqual(3);

			expect(context.pending()).toEqual(2);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								assigned: false,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: true,
								unit: "session_id",
								variant: 5,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 0,
								assigned: false,
								eligible: true,
								exposedAt: 1611141535729,
								name: "not_found",
								overridden: true,
								unit: null,
								variant: 3,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.treatment("exp_test_ab")).toThrow("ABsmartly Context is finalized.");

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.treatment("exp_test_ab")).toThrow("ABsmartly Context is finalizing.");
		});

		it("should re-evaluate audience expression when attributes change in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// First treatment call without matching attribute should return control (0)
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// Set attribute that matches the audience filter (age >= 20)
			context.attribute("age", 25);

			// Second treatment call should re-evaluate and return assigned variant (1)
			expect(context.treatment("exp_test_ab")).toEqual(1);

			// Should queue another exposure
			expect(context.pending()).toEqual(2);

			done();
		});

		it("should re-evaluate audience expression when attributes change in non-strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);

			// First treatment call without matching attribute should return assigned variant (1)
			// but with audienceMismatch = true
			expect(context.treatment("exp_test_ab")).toEqual(1);
			expect(context.pending()).toEqual(1);

			// Set attribute that matches the audience filter (age >= 20)
			context.attribute("age", 25);

			// Second treatment call should re-evaluate
			// The variant stays 1, but audienceMismatch should now be false
			expect(context.treatment("exp_test_ab")).toEqual(1);

			// Should queue another exposure since audience result changed
			expect(context.pending()).toEqual(2);

			done();
		});

		it("should not re-evaluate audience when no new attributes set", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// Set attribute first
			context.attribute("age", 15);

			// First treatment call with non-matching attribute should return control (0)
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// Second treatment call without adding new attributes should use cached assignment
			expect(context.treatment("exp_test_ab")).toEqual(0);

			// Should not queue another exposure (uses cached assignment)
			expect(context.pending()).toEqual(1);

			done();
		});

		it("should not re-evaluate audience for experiments without audience filter", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			// First treatment call
			expect(context.treatment("exp_test_abc")).toEqual(2);
			expect(context.pending()).toEqual(1);

			// Set an attribute
			context.attribute("age", 25);

			// Second treatment call should use cached assignment since no audience filter
			expect(context.treatment("exp_test_abc")).toEqual(2);

			// Should not queue another exposure
			expect(context.pending()).toEqual(1);

			done();
		});

		it("should re-evaluate from audience mismatch to match in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// First treatment call without attribute - audience mismatch, returns 0
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				// Verify first exposure had audienceMismatch = true
				expect(publisher.publish).toHaveBeenCalledWith(
					expect.objectContaining({
						exposures: [
							expect.objectContaining({
								name: "exp_test_ab",
								variant: 0,
								audienceMismatch: true,
								ruleOverride: false,
								assigned: false,
							}),
						],
					}),
					sdk,
					context,
					undefined
				);

				// Set matching attribute
				context.attribute("age", 30);

				// Second treatment should re-evaluate and return 1
				expect(context.treatment("exp_test_ab")).toEqual(1);
				expect(context.pending()).toEqual(1);

				context.publish().then(() => {
					// Verify second exposure had audienceMismatch = false
					expect(publisher.publish).toHaveBeenCalledWith(
						expect.objectContaining({
							exposures: [
								expect.objectContaining({
									name: "exp_test_ab",
									variant: 1,
									audienceMismatch: false,
									ruleOverride: false,
									assigned: true,
								}),
							],
						}),
						sdk,
						context,
						undefined
					);

					done();
				});
			});
		});

		it("should not re-evaluate when attribute set before assignment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// Set attribute before treatment call
			context.attribute("age", 25);

			// First treatment call - attribute was already set, included in assignment
			expect(context.treatment("exp_test_ab")).toEqual(1);
			expect(context.pending()).toEqual(1);

			// Second treatment call should use cached assignment
			expect(context.treatment("exp_test_ab")).toEqual(1);

			// Should not queue another exposure
			expect(context.pending()).toEqual(1);

			done();
		});

		it("should re-evaluate when attribute set after assignment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// First treatment call without attribute - audience mismatch, returns 0
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// Set attribute AFTER assignment was computed
			context.attribute("age", 25);

			// Second treatment call should re-evaluate because attrsSeq increased
			expect(context.treatment("exp_test_ab")).toEqual(1);

			// Should queue another exposure
			expect(context.pending()).toEqual(2);

			done();
		});

		it("should not invalidate cache when audience result unchanged after attribute change", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// Set attribute that doesn't match (age < 20)
			context.attribute("age", 15);

			// First treatment call - audience mismatch, returns 0
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// Set another attribute that still doesn't match (age < 20)
			context.attribute("age", 18);

			// Second treatment call - audience result unchanged (still mismatch), should use cache
			expect(context.treatment("exp_test_ab")).toEqual(0);

			// Should NOT queue another exposure since audience result didn't change
			expect(context.pending()).toEqual(1);

			done();
		});

		it("should log, not throw, when audience evaluation throws during assignment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);
			const error = new Error("audience boom");
			jest.spyOn(context._audienceMatcher, "evaluate").mockImplementation(() => {
				throw error;
			});

			expect(() => context.treatment("exp_test_ab")).not.toThrow();
			expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "error", error);

			done();
		});

		it("should treat an audience that throws as a mismatch so strict audiences fail closed", () => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);
			context.attribute("age", 25);
			expect(context.peek("exp_test_ab")).toEqual(1);

			const evaluate = jest.spyOn(context._audienceMatcher, "evaluate").mockImplementation(() => {
				throw new Error("audience boom");
			});
			context.attribute("age", 26);
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context._exposures[0].audienceMismatch).toEqual(true);

			const fresh = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);
			fresh._audienceMatcher.evaluate = evaluate;
			fresh.attribute("age", 25);
			expect(fresh.treatment("exp_test_ab")).toEqual(0);
			expect(fresh._exposures[0].audienceMismatch).toEqual(true);
		});

		it("should throw when not ready", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);

			expect(() => context.treatment("exp_test_ab")).toThrow("ABsmartly Context is not yet ready.");

			done();
		});

		it("should update attrsSeq after checking unchanged audience to avoid repeated evaluation", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			// Set attribute that doesn't match (age < 20)
			context.attribute("age", 15);

			// First treatment call - audience mismatch, returns 0
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// Set another attribute that still doesn't match
			context.attribute("age", 16);

			// Second treatment - evaluates audience but result unchanged, updates attrsSeq
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// Set yet another attribute that still doesn't match
			context.attribute("age", 17);

			// Third treatment - evaluates audience but result unchanged, updates attrsSeq
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			// No new attributes set
			// Fourth treatment - should use cache without re-evaluating
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context.pending()).toEqual(1);

			done();
		});
	});

	describe("rules evaluation", () => {
		const buildRulesResponse = (overrides = {}) => ({
			...getContextResponse,
			experiments: getContextResponse.experiments.map((x) => {
				if (x.name === "exp_test_abc") {
					return { ...x, ...overrides };
				}
				return x;
			}),
		});

		const rulesContextResponse = buildRulesResponse({
			audience: JSON.stringify({
				filter: [{ value: true }],
			}),
			assignmentRules: JSON.stringify({
				rules: [
					{
						name: "US Internal Users",
						type: "assign",
						conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
						environments: [],
						variant: 1,
					},
				],
			}),
		});

		const envScopedRulesContextResponse = buildRulesResponse({
			audience: JSON.stringify({
				filter: [{ value: true }],
			}),
			assignmentRules: JSON.stringify({
				rules: [
					{
						name: "Production Only",
						type: "assign",
						conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
						environments: ["production"],
						variant: 1,
					},
				],
			}),
		});

		const rulesStrictContextResponse = buildRulesResponse({
			audienceStrict: true,
			audience: JSON.stringify({
				filter: [{ gte: [{ var: "age" }, { value: 20 }] }],
			}),
			assignmentRules: JSON.stringify({
				rules: [
					{
						name: "US Users",
						type: "assign",
						conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
						environments: [],
						variant: 1,
					},
				],
			}),
		});

		it("should return rule variant when rule matches", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			// Normal assignment would return 2, rules force variant 1
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should expose a rule that wins over a custom assignment only once", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			context.customAssignment("exp_test_abc", 2);
			expect(context.treatment("exp_test_abc")).toEqual(1);
			expect(context.treatment("exp_test_abc")).toEqual(1);
			expect(context.pending()).toEqual(1);

			context.attribute("country", "GB");
			expect(context.treatment("exp_test_abc")).toEqual(2);
		});

		it("should not keep a rule variant for an experiment removed on refresh", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);
			expect(context.pending()).toEqual(1);

			const removedResponse = clone(rulesContextResponse);
			removedResponse.experiments = removedResponse.experiments.filter((x) => x.name !== "exp_test_abc");
			provider.getContextData.mockReturnValue(Promise.resolve(removedResponse));

			context.refresh().then(() => {
				expect(context.peek("exp_test_abc")).toEqual(0);
				expect(context.treatment("exp_test_abc")).toEqual(0);
				expect(context.pending()).toEqual(2);
				done();
			});
		});

		it("should parse assignment rules once per context data, not on every lookup", (done) => {
			const rulesString = rulesContextResponse.experiments.find((x) => x.name === "exp_test_abc").assignmentRules;
			const parse = jest.spyOn(JSON, "parse");
			const rulesParses = () => parse.mock.calls.filter(([text]) => text === rulesString).length;

			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			for (const country of ["US", "GB", "US", "DE"]) {
				context.attribute("country", country);
				context.treatment("exp_test_abc");
			}
			expect(rulesParses()).toEqual(1);

			provider.getContextData.mockReturnValue(Promise.resolve(clone(rulesContextResponse)));
			context.refresh().then(() => {
				context.attribute("country", "US");
				expect(context.treatment("exp_test_abc")).toEqual(1);
				expect(rulesParses()).toEqual(2);
				parse.mockRestore();
				done();
			});
		});

		it("revalidates a same-outcome refresh with changed rules once, then reuses the assignment", async () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);
			const changed = clone(rulesContextResponse);
			const rules = JSON.parse(changed.experiments.find((x) => x.name === "exp_test_abc").assignmentRules);
			rules.rules.push({
				name: "Never",
				type: "assign",
				conditions: { value: false },
				environments: [],
				variant: 0,
			});
			changed.experiments.find((x) => x.name === "exp_test_abc").assignmentRules = JSON.stringify(rules);
			provider.getContextData.mockReturnValue(Promise.resolve(changed));
			await context.refresh();
			const evaluate = jest.spyOn(context._audienceMatcher, "evaluateParsedRules");
			for (let i = 0; i < 3; i++) expect(context.treatment("exp_test_abc")).toEqual(1);
			expect(evaluate).toHaveBeenCalledTimes(1);
			expect(context.pending()).toEqual(1);
		});

		it("revalidates once after an unrelated attribute change, then reuses the assignment", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);
			const evaluate = jest.spyOn(context._audienceMatcher, "evaluateParsedRules");
			context.attribute("age", 30);
			for (let i = 0; i < 3; i++) expect(context.treatment("exp_test_abc")).toEqual(1);
			expect(evaluate).toHaveBeenCalledTimes(1);
			expect(context.pending()).toEqual(1);
		});

		// contracts numeric edge table: the variant is taken as written in the payload JSON. A later rule assigns
		// `next`, and normal assignment gives 2, so selected, skipped and out-of-bounds outcomes all differ.
		it.each([
			["1.0", 0, 1],
			["1e0", 0, 1],
			["1.0000000000000001", 0, 1],
			["0.0", 1, 0],
			["-0", 1, 0],
			["1e-400", 1, 0],
			["1.5", 1, 1],
			["1e-9", 0, 0],
			["1e400", 1, 1],
			["-1e400", 1, 1],
			["1e999999999", 1, 1],
			["3", 1, 2],
			["-1", 1, 2],
			["2147483648", 1, 2],
			["-2147483649", 1, 2],
			["4294967297", 1, 2],
			["1e20", 1, 2],
			["99999999999999999999", 1, 2],
			[`1${"0".repeat(400)}`, 1, 1],
		])("resolves an assign rule with variant %s (next rule %i) to %i", (variant, next, expected) => {
			const cond = '{"and":[{"eq":[{"var":"country"},{"value":"US"}]}]}';
			const response = buildRulesResponse({
				audience: null,
				assignmentRules: `{"rules":[{"name":"edge","type":"assign","conditions":${cond},"environments":[],"variant":${variant}},{"name":"next","type":"assign","conditions":${cond},"environments":[],"variant":${next}}]}`,
			});
			const context = new Context(sdk, contextOptions, contextParams, response);
			context.attribute("country", "US");
			expect(context.peek("exp_test_abc") + 0).toBe(expected);
			expect(context.treatment("exp_test_abc") + 0).toBe(expected);
		});

		it.each([
			["variants[0].config", (x) => delete x.variants[0].config],
			["variants[0].config", (x) => (x.variants[0].config = null)],
			["variants[0].name", (x) => delete x.variants[0].name],
			["variants[0].name", (x) => (x.variants[0].name = null)],
			["customFieldValues[0].type", (x) => delete x.customFieldValues[0].type],
			["customFieldValues[0].type", (x) => (x.customFieldValues[0].type = null)],
			["customFieldValues[0].value", (x) => delete x.customFieldValues[0].value],
			["customFieldValues[0].value", (x) => (x.customFieldValues[0].value = null)],
			["customFieldValues[0].name", (x) => delete x.customFieldValues[0].name],
			["customFieldValues[0].name", (x) => (x.customFieldValues[0].name = null)],
			["customFieldValues", (x) => delete x.customFieldValues],
			["customFieldValues", (x) => (x.customFieldValues = null)],
			["audience", (x) => delete x.audience],
			["audience", (x) => (x.audience = null)],
			["audienceStrict", (x) => delete x.audienceStrict],
			["audienceStrict", (x) => (x.audienceStrict = null)],
			["assignmentRules", (x) => delete x.assignmentRules],
			["assignmentRules", (x) => (x.assignmentRules = null)],
			["applications", (x) => delete x.applications],
			["applications", (x) => (x.applications = null)],
			["iteration", (x) => delete x.iteration],
			["iteration", (x) => (x.iteration = null)],
			[
				"(reordered keys)",
				(x) => {
					const entries = Object.entries(x).reverse();
					for (const key of Object.keys(x)) delete x[key];
					for (const [key, value] of entries) x[key] = value;
					x.variants = x.variants.map((v) => Object.fromEntries(Object.entries(v).reverse()));
				},
			],
		])(
			"keeps the context and other experiments working when %s is absent, null or reordered",
			async (field, edit) => {
				const damaged = clone(rulesContextResponse);
				edit(damaged.experiments.find((x) => x.name === "exp_test_abc"));
				const context = new Context(sdk, contextOptions, contextParams, damaged);
				expect(context.isReady()).toBe(true);
				expect(context.isFailed()).toBe(false);
				expect(context.treatment("exp_test_ab")).toEqual(expectedVariants["exp_test_ab"]);
				expect(() => context.treatment("exp_test_abc")).not.toThrow();
				const refreshed = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
				expect(refreshed.treatment("exp_test_ab")).toEqual(expectedVariants["exp_test_ab"]);
				provider.getContextData.mockReturnValue(Promise.resolve(damaged));
				await expect(refreshed.refresh()).resolves.toBeUndefined();
				expect(refreshed.treatment("exp_test_ab")).toEqual(expectedVariants["exp_test_ab"]);
				expect(() => refreshed.treatment("exp_test_abc")).not.toThrow();
			}
		);

		it("should return normal assignment when no rules match", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "GB");
			// No rule matches, should get normal assignment (2)
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should skip rule when environment name does not match", () => {
			client.getEnvironment.mockReturnValueOnce("staging");
			const context = new Context(sdk, contextOptions, contextParams, envScopedRulesContextResponse);
			context.attribute("country", "US");
			// Rule scoped to "production", client has "staging" — should get normal assignment (2)
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should skip environment-scoped rules when getEnvironment returns undefined", () => {
			client.getEnvironment.mockReturnValueOnce(undefined);
			const context = new Context(sdk, contextOptions, contextParams, envScopedRulesContextResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should match rule when environment name matches", () => {
			const context = new Context(sdk, contextOptions, contextParams, envScopedRulesContextResponse);
			context.attribute("country", "US");
			// Rule scoped to "production", client has "production" — should get rule variant (1)
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("override should take priority over rules", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			context.override("exp_test_abc", 0);
			expect(context.treatment("exp_test_abc")).toEqual(0);
		});

		it("should set correct flags in exposure when rule matches", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure).toMatchObject({
					id: 2,
					name: "exp_test_abc",
					unit: "session_id",
					variant: 1,
					assigned: false,
					eligible: true,
					overridden: false,
					fullOn: false,
					custom: false,
					ruleOverride: true,
				});
				done();
			});
		});

		it("should set correct flags in exposure when no rule matches (normal assignment)", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "GB");
			expect(context.treatment("exp_test_abc")).toEqual(2);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure).toMatchObject({
					id: 2,
					name: "exp_test_abc",
					unit: "session_id",
					variant: 2,
					assigned: true,
					eligible: true,
					overridden: false,
					fullOn: false,
					custom: false,
					ruleOverride: false,
				});
				done();
			});
		});

		it("should not evaluate audience when rule matches (audienceMismatch stays false)", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesStrictContextResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure).toMatchObject({
					variant: 1,
					assigned: false,
					eligible: true,
					overridden: false,
					fullOn: false,
					custom: false,
					audienceMismatch: false,
					ruleOverride: true,
				});
				done();
			});
		});

		it("should set correct flags when override takes priority over rule", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			context.override("exp_test_abc", 0);
			expect(context.treatment("exp_test_abc")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure).toMatchObject({
					variant: 0,
					assigned: false,
					overridden: true,
					fullOn: false,
					custom: false,
					ruleOverride: false,
				});
				done();
			});
		});

		it("should set correct override flags even when override variant matches rule variant", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");

			expect(context.treatment("exp_test_abc")).toEqual(1);

			context.override("exp_test_abc", 1);

			expect(context.treatment("exp_test_abc")).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposures = publishCall.exposures.filter((e) => e.name === "exp_test_abc");
				const lastExposure = exposures[exposures.length - 1];
				expect(lastExposure).toMatchObject({
					variant: 1,
					assigned: false,
					overridden: true,
					ruleOverride: false,
				});
				done();
			});
		});

		it("should invalidate cached assignment when rule result changes due to attribute change", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);

			// First call: no country set, rule doesn't match → normal assignment (2)
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);

			// Change attribute so rule now matches
			context.attribute("country", "US");

			// Second call: rule matches → should return rule variant (1), not cached (2)
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should invalidate cached assignment when rule stops matching due to attribute change", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);

			// First call: country=US, rule matches → variant 1
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);

			// Change attribute so rule no longer matches
			context.attribute("country", "GB");

			// Second call: rule no longer matches → should return normal assignment (2)
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("rule should take priority over audienceStrict when rule matches", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesStrictContextResponse);
			context.attribute("country", "US");
			// audienceStrict is on, user doesn't match audience filter (no age set),
			// but rule matches — should still get rule variant (1)
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should fall back to audienceStrict behavior when no rule matches", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesStrictContextResponse);
			context.attribute("country", "GB");
			// No rule matches, audienceStrict on, audience filter mismatch — variant 0
			expect(context.treatment("exp_test_abc")).toEqual(0);
		});

		it("should set audienceMismatch true when no rule matches and audience mismatches in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, rulesStrictContextResponse);
			context.attribute("country", "GB");
			expect(context.treatment("exp_test_abc")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure).toMatchObject({
					variant: 0,
					ruleOverride: false,
					audienceMismatch: true,
				});
				done();
			});
		});

		it("should return correct variableValue when rule forces a different variant", () => {
			const context = new Context(sdk, contextOptions, contextParams, rulesContextResponse);
			context.attribute("country", "US");
			// Rule forces variant 1 (B) which has config {"button.color":"blue"}
			// Normal assignment would be variant 2 (C) with {"button.color":"red"}
			expect(context.treatment("exp_test_abc")).toEqual(1);
			expect(context.variableValue("button.color", "default")).toEqual("blue");
		});

		it("should invalidate cache when rule switches to a different matching variant", () => {
			const twoRulesContextResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "US Users",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
							environments: [],
							variant: 1,
						},
						{
							name: "GB Users",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "GB" }] }] },
							environments: [],
							variant: 2,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, twoRulesContextResponse);

			// First: US → rule variant 1
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);

			// Switch to GB → rule variant 2
			context.attribute("country", "GB");
			expect(context.treatment("exp_test_abc")).toEqual(2);
		});

		it("should match rule with multiple and conditions", () => {
			const multiAndResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "US Internal",
							type: "assign",
							conditions: {
								and: [
									{ eq: [{ var: "country" }, { value: "US" }] },
									{ eq: [{ var: "user_type" }, { value: "internal" }] },
								],
							},
							environments: [],
							variant: 1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, multiAndResponse);

			context.attribute("country", "US");
			context.attribute("user_type", "internal");
			expect(context.treatment("exp_test_abc")).toEqual(1);

			context.attribute("user_type", "external");
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should match rule scoped to multiple environment names", () => {
			const multiEnvResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Prod and Staging",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
							environments: ["production", "staging"],
							variant: 1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, multiEnvResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should evaluate multiple or rules and match the first", () => {
			const multiOrResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "US Users",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
							environments: [],
							variant: 1,
						},
						{
							name: "GB Users",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "GB" }] }] },
							environments: [],
							variant: 2,
						},
						{
							name: "FR Users",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "FR" }] }] },
							environments: [],
							variant: 0,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, multiOrResponse);

			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(1);

			context.attribute("country", "GB");
			expect(context.treatment("exp_test_abc")).toEqual(2);

			context.attribute("country", "FR");
			expect(context.treatment("exp_test_abc")).toEqual(0);

			context.attribute("country", "DE");
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should fall back to normal assignment when rule variant is out of bounds", () => {
			const oobResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "OOB Rule",
							type: "assign",
							conditions: null,
							environments: [],
							variant: 99,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, oobResponse);
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should fall back to normal assignment when rule variant is negative", () => {
			const negResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Negative Rule",
							type: "assign",
							conditions: null,
							environments: [],
							variant: -1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, negResponse);
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should set ruleOverride flag when rule forces control variant (0)", (done) => {
			const controlRuleResponse = buildRulesResponse({
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Force Control",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
							environments: [],
							variant: 0,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, controlRuleResponse);
			context.attribute("country", "US");
			expect(context.treatment("exp_test_abc")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure).toMatchObject({
					variant: 0,
					assigned: false,
					eligible: true,
					overridden: false,
					ruleOverride: true,
				});
				done();
			});
		});

		it("should fall back to normal assignment when assignmentRules is invalid JSON", () => {
			const badJsonResponse = buildRulesResponse({
				assignmentRules: "not-valid-json{{{",
			});
			const context = new Context(sdk, contextOptions, contextParams, badJsonResponse);
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should match rule conditions on the configured application", () => {
			const appRuleResponse = buildRulesResponse({
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Website Only",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "application" }, { value: "website" }] }] },
							environments: [],
							variant: 1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, appRuleResponse);
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should match rule conditions on the configured environment, independent of the rule's environments list", () => {
			const envRuleResponse = buildRulesResponse({
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Production Only",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "environment" }, { value: "production" }] }] },
							environments: [],
							variant: 1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, envRuleResponse);
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should not match rule conditions on another environment", () => {
			const envRuleResponse = buildRulesResponse({
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Staging Only",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "environment" }, { value: "staging" }] }] },
							environments: [],
							variant: 1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, envRuleResponse);
			expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
		});

		it("should match rule conditions on a user-set environment over the configured one", () => {
			const envRuleResponse = buildRulesResponse({
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "Staging Only",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "environment" }, { value: "staging" }] }] },
							environments: [],
							variant: 1,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, envRuleResponse);
			expect(context.peek("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
			context.attribute("environment", "staging");
			expect(context.treatment("exp_test_abc")).toEqual(1);
		});

		it("should not invalidate cache when out-of-range rule variant changes to a different out-of-range value", () => {
			const oobRulesResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "OOB Rule US",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
							environments: [],
							variant: 99,
						},
						{
							name: "OOB Rule GB",
							type: "assign",
							conditions: { and: [{ eq: [{ var: "country" }, { value: "GB" }] }] },
							environments: [],
							variant: 100,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, oobRulesResponse);

			context.attribute("country", "US");
			const first = context.treatment("exp_test_abc");

			context.attribute("country", "GB");
			const second = context.treatment("exp_test_abc");

			expect(first).toEqual(second);
		});

		it("should normalise out-of-range ruleVariant to null in cached assignment", (done) => {
			const oobResponse = buildRulesResponse({
				audience: JSON.stringify({
					filter: [{ value: true }],
				}),
				assignmentRules: JSON.stringify({
					rules: [
						{
							name: "OOB Rule",
							type: "assign",
							conditions: null,
							environments: [],
							variant: 99,
						},
					],
				}),
			});
			const context = new Context(sdk, contextOptions, contextParams, oobResponse);
			context.treatment("exp_test_abc");

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				const publishCall = publisher.publish.mock.calls[0][0];
				const exposure = publishCall.exposures.find((e) => e.name === "exp_test_abc");
				expect(exposure.ruleOverride).toBe(false);
				done();
			});
		});

		describe("split rules", () => {
			const splitRulesResponse = (percentages, otherRules = []) =>
				buildRulesResponse({
					assignmentRules: JSON.stringify({
						rules: [
							{
								name: "US Users",
								type: "split",
								conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
								environments: [],
								percentages,
							},
							...otherRules,
						],
					}),
				});

			// With these seeds the unit hashes to ~0.748 (experiment seed) and ~0.682 (traffic seed), and
			// normal assignment gives variant 2, so each way of resolving the split lands on a different variant.
			it("should hash the unit with the experiment seed", () => {
				const context = new Context(sdk, contextOptions, contextParams, splitRulesResponse("70/10/20"));
				context.attribute("country", "US");
				expect(context.treatment("exp_test_abc")).toEqual(1);
			});

			it("should assign the only variant with a non-zero share", () => {
				const context = new Context(sdk, contextOptions, contextParams, splitRulesResponse("0/100/0"));
				context.attribute("country", "US");
				expect(context.treatment("exp_test_abc")).toEqual(1);
			});

			it("should set the same exposure flags as an assign rule", (done) => {
				const context = new Context(sdk, contextOptions, contextParams, splitRulesResponse("0/100/0"));
				context.attribute("country", "US");
				context.treatment("exp_test_abc");

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					const exposure = publisher.publish.mock.calls[0][0].exposures.find(
						(e) => e.name === "exp_test_abc"
					);
					expect(exposure).toEqual({
						id: 2,
						name: "exp_test_abc",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: false,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: true,
					});
					done();
				});
			});

			it("should take priority over a custom assignment", () => {
				const context = new Context(sdk, contextOptions, contextParams, splitRulesResponse("0/100/0"));
				context.attribute("country", "US");
				context.customAssignment("exp_test_abc", 2);
				expect(context.treatment("exp_test_abc")).toEqual(1);
			});

			it("should fall back to normal assignment without trying later rules when the split does not cover every variant", () => {
				const laterAssignRule = {
					name: "Everyone",
					type: "assign",
					conditions: null,
					environments: [],
					variant: 1,
				};
				const context = new Context(
					sdk,
					contextOptions,
					contextParams,
					splitRulesResponse("0/100", [laterAssignRule])
				);
				context.attribute("country", "US");
				expect(context.treatment("exp_test_abc")).toEqual(expectedVariants["exp_test_abc"]);
			});

			it("should assign variant 0 and stop at the split rule while the unit is missing, then re-resolve once it is set", () => {
				const laterAssignRule = {
					name: "Everyone",
					type: "assign",
					conditions: null,
					environments: [],
					variant: 2,
				};
				const context = new Context(
					sdk,
					contextOptions,
					{ units: { user_id: contextParams.units.user_id } },
					splitRulesResponse("0/100/0", [laterAssignRule])
				);
				context.attribute("country", "US");
				expect(context.peek("exp_test_abc")).toEqual(0);

				context.unit("session_id", contextParams.units.session_id);
				expect(context.peek("exp_test_abc")).toEqual(1);
			});

			it("should keep an assign rule's cached assignment when the unit is set later", () => {
				const context = new Context(
					sdk,
					contextOptions,
					{ units: { user_id: contextParams.units.user_id } },
					rulesContextResponse
				);
				context.attribute("country", "US");
				const assignment = context._assign("exp_test_abc");

				context.unit("session_id", contextParams.units.session_id);
				expect(context._assign("exp_test_abc")).toBe(assignment);
			});

			it("should re-resolve once the unit is set when a split rule starts matching on the same variant as the previous rule", () => {
				const fallbackRule = {
					name: "Everyone",
					type: "assign",
					conditions: null,
					environments: [],
					variant: 0,
				};
				const context = new Context(
					sdk,
					contextOptions,
					{ units: { user_id: contextParams.units.user_id } },
					splitRulesResponse("0/100/0", [fallbackRule])
				);
				expect(context.peek("exp_test_abc")).toEqual(0);

				context.attribute("country", "US");
				expect(context.peek("exp_test_abc")).toEqual(0);

				context.unit("session_id", contextParams.units.session_id);
				expect(context.peek("exp_test_abc")).toEqual(1);
			});

			it("should keep an exposed split on variant 0 after its unit is set, and expose it only once", (done) => {
				const context = new Context(
					sdk,
					contextOptions,
					{ units: { user_id: contextParams.units.user_id } },
					splitRulesResponse("0/100/0")
				);
				context.attribute("country", "US");
				expect(context.treatment("exp_test_abc")).toEqual(0);

				context.unit("session_id", contextParams.units.session_id);
				context.attribute("unrelated", true);
				expect(context.treatment("exp_test_abc")).toEqual(0);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					const exposures = publisher.publish.mock.calls[0][0].exposures;
					expect(exposures.filter((e) => e.name === "exp_test_abc").map((e) => e.variant)).toEqual([0]);
					done();
				});
			});

			it("should keep an exposed split on variant 0 after its unit is set when a custom assignment lost to it", (done) => {
				const context = new Context(
					sdk,
					contextOptions,
					{ units: { user_id: contextParams.units.user_id } },
					splitRulesResponse("0/100/0")
				);
				context.attribute("country", "US");
				context.customAssignment("exp_test_abc", 2);
				expect(context.treatment("exp_test_abc")).toEqual(0);

				context.unit("session_id", contextParams.units.session_id);
				expect(context.treatment("exp_test_abc")).toEqual(0);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					const exposures = publisher.publish.mock.calls[0][0].exposures;
					expect(exposures.filter((e) => e.name === "exp_test_abc").map((e) => e.variant)).toEqual([0]);
					done();
				});
			});

			it("should give the full-on variant while the unit is missing on a full-on experiment", () => {
				const fullOnResponse = buildRulesResponse({
					fullOnVariant: 2,
					assignmentRules: JSON.stringify({
						rules: [
							{
								name: "Everyone",
								type: "split",
								conditions: null,
								environments: [],
								percentages: "0/100/0",
							},
						],
					}),
				});
				const context = new Context(
					sdk,
					contextOptions,
					{ units: { user_id: contextParams.units.user_id } },
					fullOnResponse
				);
				expect(context.peek("exp_test_abc")).toEqual(2);

				context.unit("session_id", contextParams.units.session_id);
				expect(context.peek("exp_test_abc")).toEqual(1);
			});
		});
	});

	describe("holdouts", () => {
		// All fixtures below are ported verbatim (field-for-field) from the real cross-sdk-tests
		// scenario battery at ~/git_tree/sdks/cross-sdk-tests/test_scenarios_complete.json, indices
		// 202-221 (scenarios 203-222). Each it() names the real scenario number it ports. Two
		// scenarios in that range are deliberately not ported 1:1 as separate it() blocks:
		//   - 209 ("Old-Payload Tolerance For Uncovered Experiment") is an inertness baseline that
		//     must pass identically on a holdout-unaware SDK; it exercises no holdout-specific code
		//     path beyond what scenario 206 (opt-in coverage) already covers here.
		//   - 212 ("Independent Holdouts Across Experiments") exercises the same
		//     held-out/not-held-out-with-independent-seeds shape already covered by the combination
		//     of scenarios 203 and 204 below, just spread across two experiments instead of one.
		const buildHoldoutResponse = (experiments, holdouts) => ({ experiments, holdouts });

		// Scenario 203 (index 202): a unit landing in a holdout's variant 0 gets control for the
		// experiment it covers (no exposure of its own) and exactly one exposure for the holdout.
		it("suppresses the covered experiment and fires only the holdout's exposure when held out (scenario 203)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_held_out",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_a",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_holdout_held_out")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 11,
						name: "holdout_a",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 204 (index 203): a unit outside the holdout's suppressed arm assigns to the
		// covered experiment exactly as it would without holdouts, plus one exposure for the
		// holdout carrying its nonzero (not-held-out) variant — holdouts always fire on first
		// evaluation, not only when they actually suppress.
		it("assigns normally and still fires the holdout's own exposure when not held out (scenario 204)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_not_held_out",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_a",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const notHeldOutParams = { units: { session_id: "b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3" } };
			const context = new Context(sdk, contextOptions, notHeldOutParams, response);
			expect(context.treatment("exp_holdout_not_held_out")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 1,
						name: "exp_holdout_not_held_out",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
					{
						id: 11,
						name: "holdout_a",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 205 (index 204): an experiment covered by two holdouts is suppressed if the unit
		// is held out by EITHER one (union semantics). Pinned so the low-id holdout does NOT hold the
		// unit out and the high-id holdout does, ruling out an implementation that only ever consults
		// holdouts[0]. Both holdouts still emit their own independent exposure.
		it("suppresses via union when the higher-id holdout holds the unit out (scenario 205)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_union",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [11, 12],
					},
				],
				[
					{
						id: 11,
						name: "holdout_low_id",
						iteration: 1,
						unitType: "session_id",
						seedHi: 1,
						seedLo: 222,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
					{
						id: 12,
						name: "holdout_high_id",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_holdout_union")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 11,
						name: "holdout_low_id",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
					{
						id: 12,
						name: "holdout_high_id",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 206 (index 205): holdout coverage never leaks to a sibling experiment lacking
		// holdoutIds, even when that sibling shares the same unit and context as an experiment the
		// same holdout suppresses.
		it("does not leak suppression to a sibling experiment with no holdoutIds (scenario 206)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_covered",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [11],
					},
					{
						id: 2,
						name: "exp_holdout_uncovered_sibling",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
					},
				],
				[
					{
						id: 11,
						name: "holdout_a",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_holdout_covered")).toEqual(0);
			expect(context.treatment("exp_holdout_uncovered_sibling")).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 11,
						name: "holdout_a",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
					{
						id: 2,
						name: "exp_holdout_uncovered_sibling",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 207 (index 206): a holdoutIds entry with no matching holdouts[] element is
		// silently ignored - wire inconsistency tolerance, not an error - while a second, valid id in
		// the same list still applies normally.
		it("tolerates a dangling holdoutId while a valid one in the same list still applies (scenario 207)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_dangling_plus_valid",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [999, 11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_a",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			// Fixed per final-review finding M-4: the construction and the async publish
			// assertions are split apart. `.not.toThrow()` only catches SYNCHRONOUS throws, so
			// wrapping the `.then()` callback (with its `done()` call) inside it let any assertion
			// failure inside the callback escape as an unhandled rejection / test timeout instead
			// of a clean, attributable test failure. The synchronous construction is asserted not
			// to throw on its own, and the publish/exposure assertions run unwrapped afterward,
			// matching how every other test in this block is structured.
			expect(() => new Context(sdk, contextOptions, contextParams, response)).not.toThrow();

			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_holdout_dangling_plus_valid")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 11,
						name: "holdout_a",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 208 (index 207): a holdout suppresses a full-on experiment (fullOnVariant != 0)
		// exactly as it does a traffic-eligible one - explicit holdoutIds coverage, not full-on
		// status, decides suppression.
		it("suppresses a full-on experiment regardless of its fullOnVariant (scenario 208)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_fullon",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 2,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
							{ name: "C", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_a",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_holdout_fullon")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 11,
						name: "holdout_a",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 210 (index 209): an explicit override wins over holdout membership for the
		// experiment's own assignment; the override path still evaluates coverage, so the holdout's
		// own exposure fires alongside it.
		it("lets override win the variant while the holdout still fires its own exposure (scenario 210)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_override",
						iteration: 1,
						unitType: "session_id",
						seedHi: 3603515,
						seedLo: 233373850,
						split: [0.5, 0.5],
						trafficSeedHi: 449867249,
						trafficSeedLo: 455443629,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [1],
					},
				],
				[
					{
						id: 1,
						name: "holdout_override_precedence",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			context.override("exp_holdout_override", 1);
			expect(context.treatment("exp_holdout_override")).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 1,
						name: "exp_holdout_override",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: false,
						eligible: true,
						overridden: true,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
					{
						id: 1,
						name: "holdout_override_precedence",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 211 (index 210): holdout membership forces control and suppresses the
		// experiment's own exposure even with a custom assignment on file; only the holdout's own
		// exposure fires.
		it("lets holdout suppression beat a custom assignment (scenario 211)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_custom",
						iteration: 1,
						unitType: "session_id",
						seedHi: 3603515,
						seedLo: 233373850,
						split: [0.5, 0.5],
						trafficSeedHi: 449867249,
						trafficSeedLo: 455443629,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [1],
					},
				],
				[
					{
						id: 1,
						name: "holdout_custom_precedence",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			context.customAssignment("exp_holdout_custom", 1);
			expect(context.treatment("exp_holdout_custom")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 1,
						name: "holdout_custom_precedence",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 213 (index 212): the same unit and shared holdout definition produce consistent
		// holdout membership across two different covered experiments; the shared holdout's own
		// exposure fires once on first evaluation and neither covered experiment fires its own
		// exposure — the second call must fire nothing at all, not even a duplicate holdout exposure.
		it("fires a shared holdout's exposure once across two covered experiments (scenario 213)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_shared_a",
						iteration: 1,
						unitType: "session_id",
						seedHi: 3603515,
						seedLo: 233373850,
						split: [0.5, 0.5],
						trafficSeedHi: 449867249,
						trafficSeedLo: 455443629,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [1],
					},
					{
						id: 2,
						name: "exp_shared_b",
						iteration: 1,
						unitType: "session_id",
						seedHi: 3603515,
						seedLo: 233373850,
						split: [0.5, 0.5],
						trafficSeedHi: 449867249,
						trafficSeedLo: 455443629,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [1],
					},
				],
				[
					{
						id: 1,
						name: "holdout_shared",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);

			expect(context.treatment("exp_shared_a")).toEqual(0);
			expect(publisher.publish.mock.calls.length).toEqual(0); // nothing published yet; check pending directly
			expect(context.pending()).toEqual(1);

			expect(context.treatment("exp_shared_b")).toEqual(0);
			// exp_shared_b is also suppressed, and the shared holdout already fired for exp_shared_a —
			// no further exposures of any kind should be queued.
			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			// Tightened per final-review finding M-3: assert the exact exposures array (matching
			// every other test in this describe block) so this verifies the SPECIFIC exposure that
			// fired is the shared holdout's own — not merely that exactly one exposure fired, which
			// would pass even if the wrong exposure (e.g. exp_shared_a's own) had fired instead.
			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 1,
						name: "holdout_shared",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenarios 214-220 (indices 213-219): the three-arm holdout battery. Same shared unit
		// (e791e240fcd3df7d238cfc285f475e8152fcc0ec) throughout; each scenario pins a distinct arm
		// semantic.
		describe("holdout arms battery", () => {
			// Scenario 214 (index 213): a 3-arm holdout's variant 0 forces control for every covered
			// experiment, full-on or not, identically to a 2-arm holdout's variant 0; the holdout's
			// own exposure fires once at variant 0 and neither covered experiment emits its own
			// exposure.
			it("3-arm variant 0 holds out both full-on and non-full-on covered experiments (scenario 214)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_three_arm_0_non_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [21],
						},
						{
							id: 2,
							name: "exp_three_arm_0_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 2,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
								{ name: "C", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [21],
						},
					],
					[
						{
							id: 21,
							name: "holdout_three_arm_v0",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 1,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.treatment("exp_three_arm_0_non_fullon")).toEqual(0);
				expect(context.pending()).toEqual(1);

				expect(context.treatment("exp_three_arm_0_fullon")).toEqual(0);
				expect(context.pending()).toEqual(1);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 21,
							name: "holdout_three_arm_v0",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 0,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// Scenario 215 (index 214): a 3-arm holdout's variant 1 forces control only for a covered
			// experiment with fullOnVariant==0; a covered full-on experiment (fullOnVariant!=0) takes
			// its normal assignment path and is assigned its own fullOnVariant with fullOn=true, not
			// suppressed.
			it("3-arm variant 1 holds out only the non-full-on experiment (scenario 215)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_three_arm_1_non_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [22],
						},
						{
							id: 2,
							name: "exp_three_arm_1_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 2,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
								{ name: "C", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [22],
						},
					],
					[
						{
							id: 22,
							name: "holdout_three_arm_v1",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 3,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);
				expect(context.treatment("exp_three_arm_1_non_fullon")).toEqual(0);
				expect(context.treatment("exp_three_arm_1_fullon")).toEqual(2);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 22,
							name: "holdout_three_arm_v1",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 2,
							name: "exp_three_arm_1_fullon",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 2,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: true,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// Scenario 216 (index 215): a 3-arm holdout's variant 2 (normal traffic) evaluates every
			// covered experiment exactly as if uncovered, full-on or not; the holdout's own exposure
			// fires once at variant 2.
			it("3-arm variant 2 defers to the normal path for every covered experiment (scenario 216)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_three_arm_2_non_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [23],
						},
						{
							id: 2,
							name: "exp_three_arm_2_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 2,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
								{ name: "C", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [23],
						},
					],
					[
						{
							id: 23,
							name: "holdout_three_arm_v2",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 0,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);
				expect(context.treatment("exp_three_arm_2_non_fullon")).toEqual(1);
				expect(context.treatment("exp_three_arm_2_fullon")).toEqual(2);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 1,
							name: "exp_three_arm_2_non_fullon",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 23,
							name: "holdout_three_arm_v2",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 2,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 2,
							name: "exp_three_arm_2_fullon",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 2,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: true,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// Scenario 217 (index 216): a full-on experiment covered by a 3-arm holdout's variant 1 is
			// not short-circuited to its fullOnVariant: audienceStrict is evaluated first, so an
			// audience mismatch still forces control (not suppression) with assigned=false and
			// audienceMismatch=true; the experiment's own exposure fires because it was evaluated and
			// rejected by audience, not held out.
			it("3-arm variant 1 defers to the normal path for an audience mismatch (scenario 217)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_three_arm_1_audience_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 2,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
								{ name: "C", config: null },
							],
							audience: JSON.stringify({ filter: [{ gte: [{ var: "age" }, { value: 20 }] }] }),
							audienceStrict: true,
							customFieldValues: null,
							holdoutIds: [24],
						},
					],
					[
						{
							id: 24,
							name: "holdout_three_arm_v1",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 3,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);
				context.attribute("age", 5);
				expect(context.treatment("exp_three_arm_1_audience_fullon")).toEqual(0);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 1,
							name: "exp_three_arm_1_audience_fullon",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 0,
							assigned: false,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: true,
							ruleOverride: false,
						},
						{
							id: 24,
							name: "holdout_three_arm_v1",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// Scenario 218 (index 217): the same full-on/audience-mismatch experiment, covered
			// instead by the 3-arm holdout's variant 2 (normal traffic), yields the identical verdict
			// as scenario 217's variant 1: control, assigned=false, audienceMismatch=true. Pins that
			// arm 1 defers to the normal assignment path instead of short-circuiting to the full-on
			// variant.
			it("3-arm variant 2 reaches the identical audience-mismatch verdict as variant 1 (scenario 218)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_three_arm_2_audience_fullon",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 2,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
								{ name: "C", config: null },
							],
							audience: JSON.stringify({ filter: [{ gte: [{ var: "age" }, { value: 20 }] }] }),
							audienceStrict: true,
							customFieldValues: null,
							holdoutIds: [25],
						},
					],
					[
						{
							id: 25,
							name: "holdout_three_arm_v2",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 0,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);
				context.attribute("age", 5);
				expect(context.treatment("exp_three_arm_2_audience_fullon")).toEqual(0);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 1,
							name: "exp_three_arm_2_audience_fullon",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 0,
							assigned: false,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: true,
							ruleOverride: false,
						},
						{
							id: 25,
							name: "holdout_three_arm_v2",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 2,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// Scenario 219 (index 218): a covered experiment is suppressed if EITHER applicable
			// holdout holds it out, even when a 3-arm holdout's own arm (variant 2, normal traffic)
			// would not have held it out on its own; both holdouts still emit their own independent
			// exposure with their own variant. A second experiment covered only by the
			// non-suppressing 3-arm holdout takes its normal assignment path and emits its own
			// exposure, proving that holdout 22's arm is not itself suppressing.
			it("union: a 2-arm holdout holds out while the applicable 3-arm holdout does not (scenario 219)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_union_two_arm_wins",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [11, 22],
						},
						{
							id: 2,
							name: "exp_only_three_arm_normal_path",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [22],
						},
					],
					[
						{
							id: 11,
							name: "holdout_union_two_arm",
							iteration: 1,
							unitType: "session_id",
							seedHi: 13,
							seedLo: 111,
							split: [0.1, 0.9],
						},
						{
							id: 22,
							name: "holdout_union_three_arm",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 0,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);
				expect(context.treatment("exp_union_two_arm_wins")).toEqual(0);
				expect(context.treatment("exp_only_three_arm_normal_path")).toEqual(1);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 11,
							name: "holdout_union_two_arm",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 0,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 22,
							name: "holdout_union_three_arm",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 2,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 2,
							name: "exp_only_three_arm_normal_path",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// Scenario 220 (index 219): union, the other direction: a 3-arm holdout's variant 1 holds
			// a non-full-on covered experiment out even when an applicable 2-arm holdout alone would
			// not have; both holdouts still emit their own independent exposure with their own
			// variant. A second experiment covered only by the non-suppressing 2-arm holdout takes its
			// normal assignment path and emits its own exposure, proving that holdout 11's arm is not
			// itself suppressing.
			it("union: a 3-arm holdout holds out while the applicable 2-arm holdout does not (scenario 220)", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_union_three_arm_wins",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [11, 22],
						},
						{
							id: 2,
							name: "exp_only_two_arm_normal_path",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [11],
						},
					],
					[
						{
							id: 11,
							name: "holdout_union_two_arm",
							iteration: 1,
							unitType: "session_id",
							seedHi: 1,
							seedLo: 222,
							split: [0.1, 0.9],
						},
						{
							id: 22,
							name: "holdout_union_three_arm",
							iteration: 1,
							unitType: "session_id",
							seedHi: 0,
							seedLo: 3,
							split: [0.3, 0.3, 0.4],
							holdoutType: "all_full_on",
						},
					]
				);

				const context = new Context(sdk, contextOptions, contextParams, response);
				expect(context.treatment("exp_union_three_arm_wins")).toEqual(0);
				expect(context.treatment("exp_only_two_arm_normal_path")).toEqual(1);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
						{
							id: 11,
							name: "holdout_union_two_arm",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 22,
							name: "holdout_union_three_arm",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
						{
							id: 2,
							name: "exp_only_two_arm_normal_path",
							unit: "session_id",
							exposedAt: timeOrigin,
							variant: 1,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: false,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});
		});

		// Scenario 221 (index 220): a covered full-on experiment can resolve before its unit type is
		// installed; after unit() supplies that unit, resolving it again publishes the holdout
		// exposure that was unavailable during the first evaluation. This is a regression test for
		// the Task 6 fix round (C-1): a real bug existed here (the holdout exposure was permanently
		// lost) and was fixed via _invalidateAssignmentsPinnedWithMissingUnit plus a change to
		// _unitHash's negative-result caching.
		it("publishes the previously-unavailable holdout exposure once its late unit is set (scenario 221)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_late_unit_fullon",
						iteration: 1,
						unitType: "user_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5, 0.0],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 2,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
							{ name: "C", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_late_user_id",
						iteration: 1,
						unitType: "user_id",
						seedHi: 1,
						seedLo: 222,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const lateUnitParams = { units: { session_id: "context-created-without-user-id" } };
			const context = new Context(sdk, contextOptions, lateUnitParams, response);

			// Before the covered unit type is installed: resolves via the full-on path (no unit
			// needed for that), the holdout can't be resolved yet, and peek() fires no exposures.
			expect(context.peek("exp_holdout_late_unit_fullon")).toEqual(2);
			expect(context.pending()).toEqual(0);

			context.unit("user_id", "e791e240fcd3df7d238cfc285f475e8152fcc0ec");

			expect(context.treatment("exp_holdout_late_unit_fullon")).toEqual(2);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 1,
						name: "exp_holdout_late_unit_fullon",
						unit: "user_id",
						exposedAt: timeOrigin,
						variant: 2,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: true,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
					{
						id: 11,
						name: "holdout_late_user_id",
						unit: "user_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// Scenario 222 (index 221): identical to scenario 214 (three-arm variant 0), but the holdout
		// definition omits the holdoutType field entirely. An SDK must derive the holdout's arm count
		// from its split length alone, so suppression of both the full-on and non-full-on covered
		// experiments is unchanged. Pins that holdoutType is not required on the wire and arm count
		// is never read from it.
		it("derives 3-arm arity from split length alone, with no holdoutType field on the wire (scenario 222)", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_three_arm_0_non_fullon",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0.0, 1.0],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [21],
					},
					{
						id: 2,
						name: "exp_three_arm_0_fullon",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0.0, 1.0],
						fullOnVariant: 2,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
							{ name: "C", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutIds: [21],
					},
				],
				[
					{
						id: 21,
						name: "holdout_arity_from_split",
						iteration: 1,
						unitType: "session_id",
						seedHi: 0,
						seedLo: 1,
						split: [0.3, 0.3, 0.4],
						// deliberately no holdoutType field
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_three_arm_0_non_fullon")).toEqual(0);
			expect(context.treatment("exp_three_arm_0_fullon")).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 21,
						name: "holdout_arity_from_split",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		// A matching assignmentRules rule (a JS-SDK-only feature) wins over holdout suppression,
		// the same way an explicit override() does: it's an author-specified assignment (flagged
		// `ruleOverride`, excluded from stats), not the experiment's own randomized/custom path
		// that suppression is meant to gate. The holdout fixture (id 11, seedHi 13, seedLo 111,
		// split [0.1, 0.9]) is identical to scenario 203's holdout_a, which is already proven to
		// hold out the default `contextParams` unit — proving suppression is genuinely in play
		// here and the rule is what overrides it, not merely the holdout never applying.
		it("lets a matching assignment rule's variant win over holdout suppression", (done) => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_rules",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						assignmentRules: JSON.stringify({
							rules: [
								{
									name: "US Internal Users",
									type: "assign",
									conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
									environments: [],
									variant: 1,
								},
							],
						}),
						customFieldValues: null,
						holdoutIds: [11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_rules_suppression",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			context.attribute("country", "US");

			expect(context.treatment("exp_holdout_rules")).toEqual(1);

			// `ruleOverride` is set and `assigned` stays false (a rule match is not a randomized
			// assignment), matching the semantics of every other rule-matched assignment.
			const assignment = context._assignments["exp_holdout_rules"];
			expect(assignment.ruleOverride).toEqual(true);
			expect(assignment.assigned).toEqual(false);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish.mock.calls[0][0].exposures).toEqual([
					{
						id: 1,
						name: "exp_holdout_rules",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 1,
						assigned: false,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: true,
					},
					{
						id: 11,
						name: "holdout_rules_suppression",
						unit: "session_id",
						exposedAt: timeOrigin,
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					},
				]);
				done();
			});
		});

		it("lets a matching split rule win over holdout suppression", () => {
			const response = buildHoldoutResponse(
				[
					{
						id: 1,
						name: "exp_holdout_split_rule",
						iteration: 1,
						unitType: "session_id",
						seedHi: 100,
						seedLo: 200,
						split: [0.5, 0.5],
						trafficSeedHi: 1,
						trafficSeedLo: 2,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [{ name: "website" }],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						assignmentRules: JSON.stringify({
							rules: [
								{
									name: "US Users",
									type: "split",
									conditions: { and: [{ eq: [{ var: "country" }, { value: "US" }] }] },
									environments: [],
									percentages: "0/100",
								},
							],
						}),
						customFieldValues: null,
						holdoutIds: [11],
					},
				],
				[
					{
						id: 11,
						name: "holdout_split_rule_suppression",
						iteration: 1,
						unitType: "session_id",
						seedHi: 13,
						seedLo: 111,
						split: [0.1, 0.9],
						trafficSeedHi: 0,
						trafficSeedLo: 0,
						trafficSplit: [0, 1],
						fullOnVariant: 0,
						applications: [],
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: null },
						],
						audience: null,
						audienceStrict: false,
						customFieldValues: null,
						holdoutType: "full",
					},
				]
			);

			const context = new Context(sdk, contextOptions, contextParams, response);
			context.attribute("country", "US");

			expect(context.treatment("exp_holdout_split_rule")).toEqual(1);
			expect(context._assignments["exp_holdout_split_rule"].suppressed).toEqual(true);
		});

		// Final-review Finding I-2, Test A: regression coverage for Task 5's override-fast-path
		// fix (commit 716430c). Before that fix, the `hasOverride` branch in `_assign()` returned
		// the cached assignment early on `overridden && variant match` alone, without checking
		// `holdoutSetMatches` — so an already-overridden experiment whose holdout coverage changed
		// across a refresh (here: holdout coverage added where there was none) kept returning the
		// same frozen assignment forever, and the newly-applicable holdout's own exposure could
		// never fire. This constructs exactly that: cache an overridden assignment with NO holdout
		// coverage, refresh so the SAME experiment now has holdoutIds, and confirm the holdout's
		// own exposure fires on the next treatment() call (proving the fast path rebuilt rather
		// than returning the stale pinned holdouts/holdoutAssignments from before the refresh).
		it("Task 5 regression: override fast path revalidates the holdout set added by a refresh (I-2 Test A)", (done) => {
			const baseExperiment = {
				id: 1,
				name: "exp_override_holdout_added",
				iteration: 1,
				unitType: "session_id",
				seedHi: 100,
				seedLo: 200,
				split: [0.5, 0.5],
				trafficSeedHi: 1,
				trafficSeedLo: 2,
				trafficSplit: [0, 1],
				fullOnVariant: 0,
				applications: [{ name: "website" }],
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: null },
				],
				audience: null,
				audienceStrict: false,
				customFieldValues: null,
			};

			const initialResponse = buildHoldoutResponse([baseExperiment], []);

			const holdout = {
				id: 11,
				name: "holdout_added_after_override",
				iteration: 1,
				unitType: "session_id",
				seedHi: 13,
				seedLo: 111,
				split: [0.1, 0.9],
				trafficSeedHi: 0,
				trafficSeedLo: 0,
				trafficSplit: [0, 1],
				fullOnVariant: 0,
				applications: [],
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: null },
				],
				audience: null,
				audienceStrict: false,
				customFieldValues: null,
				holdoutType: "full",
			};

			const refreshedResponse = buildHoldoutResponse([{ ...baseExperiment, holdoutIds: [11] }], [holdout]);

			const context = new Context(sdk, contextOptions, contextParams, initialResponse);
			context.override("exp_override_holdout_added", 1);

			// Caches the overridden assignment with no holdout coverage yet.
			expect(context.treatment("exp_override_holdout_added")).toEqual(1);
			expect(context.pending()).toEqual(1);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshedResponse));

			context.refresh().then(() => {
				// Pre-fix: this returns the stale cached assignment (holdouts: undefined) without
				// ever resolving the newly-applicable holdout, so its own exposure never fires.
				// Override still wins the variant either way (scenario 210's precedent) — the
				// regression is specifically about the holdout's own exposure never being able to
				// fire once coverage is added after the override was cached.
				expect(context.treatment("exp_override_holdout_added")).toEqual(1);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					const exposures = publisher.publish.mock.calls[0][0].exposures;
					const holdoutExposure = exposures.find((e) => e.name === "holdout_added_after_override");

					expect(holdoutExposure).toMatchObject({
						id: 11,
						unit: "session_id",
						variant: 0,
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					});
					done();
				});
			});
		});

		// Final-review Finding I-2, Test B: regression coverage for Task 5's holdout-arm-count
		// pinning fix (commit 716430c). Before that fix, suppression read the arm count live from
		// `holdouts[i].data.split.length` instead of the pinned `holdoutArmCount` on the holdout's
		// own cached Assignment — but `_getHoldoutAssignment`'s cache only invalidates on (id,
		// iteration) change, so a same-iteration split-length change (not expected on the real
		// wire, but exactly the edge case the fix protects against) could desync the live arm
		// count from the arm count the resolved variant was actually interpreted against.
		//
		// Construct: resolve a 2-arm holdout for one experiment (pinning holdoutArmCount: 2 and
		// variant: 1, both cached independently of any one covered experiment). Refresh so the
		// SAME holdout (same id, same iteration) now reports a 3-arm split. Query a SECOND,
		// previously-unqueried experiment (fullOnVariant: 0, the arm-1-specific case per
		// isHeldOutBy) covered by the same holdout: its own assignment is built fresh, so it must
		// resolve the holdout via `_getHoldoutAssignment`, hitting the (id, iteration) cache seeded
		// by the first experiment. The seeds are chosen so the two arm counts disagree on the
		// verdict: isHeldOutBy(1, 2, fullOnVariant=0) is false (2-arm, non-suppressing) but
		// isHeldOutBy(1, 3, fullOnVariant=0) is true (3-arm variant 1 forces control when
		// fullOnVariant===0) — so if the live (3) arm count were used instead of the pinned (2)
		// one, the second experiment would flip from "assigned normally" to "suppressed
		// (assigned: false, no own exposure)". Asserting it stays assigned normally (with its own
		// exposure firing) after the refresh proves the pinned value governs, not the live one.
		it("Task 5 regression: same-iteration holdout split-length change does not desync the pinned arm count (I-2 Test B)", (done) => {
			const holdoutTwoArm = {
				id: 11,
				name: "holdout_pin_test",
				iteration: 1,
				unitType: "session_id",
				seedHi: 13,
				seedLo: 111,
				split: [0.1, 0.9],
				trafficSeedHi: 0,
				trafficSeedLo: 0,
				trafficSplit: [0, 1],
				fullOnVariant: 0,
				applications: [],
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: null },
				],
				audience: null,
				audienceStrict: false,
				customFieldValues: null,
				holdoutType: "full",
			};

			const expA = {
				id: 1,
				name: "exp_pin_seed_a",
				iteration: 1,
				unitType: "session_id",
				seedHi: 100,
				seedLo: 200,
				split: [0.5, 0.5],
				trafficSeedHi: 1,
				trafficSeedLo: 2,
				trafficSplit: [0, 1],
				fullOnVariant: 0,
				applications: [{ name: "website" }],
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: null },
				],
				audience: null,
				audienceStrict: false,
				customFieldValues: null,
				holdoutIds: [11],
			};

			const initialResponse = buildHoldoutResponse([expA], [holdoutTwoArm]);

			// Same unit hashed by scenario 204 to resolve this identical holdout definition
			// (seedHi 13, seedLo 111, split [0.1, 0.9]) to variant 1 — i.e. NOT held out under a
			// 2-arm interpretation.
			const pinParams = { units: { session_id: "b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3" } };
			const context = new Context(sdk, contextOptions, pinParams, initialResponse);

			// Seeds _getHoldoutAssignment's cache: resolves and pins holdoutArmCount: 2 (the split
			// length live at this moment) alongside variant: 1. Matches scenario 204's verdict for
			// the identical holdout+unit pairing (not held out under 2 arms).
			expect(context.treatment("exp_pin_seed_a")).toEqual(0);

			// fullOnVariant: 0 is the key choice here — isHeldOutBy's 3-arm/variant-1 rule only
			// forces control when the covered experiment's fullOnVariant === 0, so this is the
			// only shape where the pinned (2) vs. live (3) arm count actually disagree on the
			// suppression verdict.
			const expB = {
				...expA,
				id: 2,
				name: "exp_pin_seed_b",
			};

			// Same holdout id AND iteration — the key precondition — but now 3 arms instead of 2.
			const holdoutThreeArm = { ...holdoutTwoArm, split: [0.3, 0.3, 0.4] };

			const refreshedResponse = buildHoldoutResponse([expA, expB], [holdoutThreeArm]);

			provider.getContextData.mockReturnValue(Promise.resolve(refreshedResponse));

			context.refresh().then(() => {
				// exp_pin_seed_b is queried for the first time here, so its own assignment is built
				// fresh and must resolve the holdout via _getHoldoutAssignment, hitting the (id,
				// iteration) cache seeded above.
				//   Pinned arm count (2, correct): isHeldOutBy(1, 2, 0) is false -> NOT suppressed
				//     -> normal traffic-split assignment path -> assigned: true, own exposure fires.
				//   Live arm count (3, the pre-fix bug): isHeldOutBy(1, 3, 0) is true -> suppressed
				//     -> assigned: false, variant forced to 0, own exposure does NOT fire.
				context.treatment("exp_pin_seed_b");

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					const exposures = publisher.publish.mock.calls[0][0].exposures;
					const ownExposure = exposures.find((e) => e.name === "exp_pin_seed_b");

					expect(ownExposure).toMatchObject({
						assigned: true,
						eligible: true,
						overridden: false,
						fullOn: false,
						custom: false,
						audienceMismatch: false,
						ruleOverride: false,
					});
					done();
				});
			});
		});

		// This behavior is inherited from java-sdk's Context (Context.java:325-381,
		// invalidateAssignmentsPinnedWithMissingUnit) and is intentionally left unchanged here for
		// parity. Documented as known behavior, not a target for a JS-only fix.
		describe("holdouts: known java-sdk-parity behavior (not fixed here)", () => {
			// A full-on experiment's own variant never needs a unit, so treatment() can resolve and
			// expose it before the covered experiment's unit type is ever installed. If a holdout
			// covering it also needs that unit, its own assignment resolves to null and gets pinned
			// into the (now-exposed) assignment's holdoutAssignments. Once installed, `unit()`'s
			// eviction only clears UNEXPOSED assignments (to avoid double-firing the covered
			// experiment's own exposure — see the next test) — so this assignment, already exposed,
			// is never evicted, and the holdout's null entry can never be repaired. The holdout's own
			// exposure is lost for the life of the context. java-sdk has the identical gap.
			it("permanently loses a holdout's exposure when treatment() (not peek()) resolves a full-on experiment before its unit is set", (done) => {
				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_holdout_treatment_before_unit",
							iteration: 1,
							unitType: "user_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5, 0.0],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0, 1],
							fullOnVariant: 2,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
								{ name: "C", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [11],
						},
					],
					[
						{
							id: 11,
							name: "holdout_treatment_before_unit",
							iteration: 1,
							unitType: "user_id",
							seedHi: 1,
							seedLo: 222,
							split: [0.1, 0.9],
							trafficSeedHi: 0,
							trafficSeedLo: 0,
							trafficSplit: [0, 1],
							fullOnVariant: 0,
							applications: [],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutType: "full",
						},
					]
				);

				const lateUnitParams = { units: { session_id: "context-created-without-user-id" } };
				const context = new Context(sdk, contextOptions, lateUnitParams, response);

				// treatment() (not peek()) fires the covered experiment's own exposure immediately,
				// since full-on doesn't need a unit — pinning a null holdout entry as a side effect.
				expect(context.treatment("exp_holdout_treatment_before_unit")).toEqual(2);
				expect(context.pending()).toEqual(1);

				context.unit("user_id", "e791e240fcd3df7d238cfc285f475e8152fcc0ec");

				expect(context.treatment("exp_holdout_treatment_before_unit")).toEqual(2);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.publish().then(() => {
					const exposures = publisher.publish.mock.calls[0][0].exposures;
					// Known limitation: only the covered experiment's own exposure is ever published.
					// The holdout's exposure never fires, even though its unit is now available.
					expect(exposures).toEqual([
						{
							id: 1,
							name: "exp_holdout_treatment_before_unit",
							unit: "user_id",
							exposedAt: timeOrigin,
							variant: 2,
							assigned: true,
							eligible: true,
							overridden: false,
							fullOn: true,
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						},
					]);
					done();
				});
			});

			// This behavior is inherited from java-sdk's Context (Context.java:974-1005,
			// experimentMatches/holdoutSetMatches) and is intentionally left unchanged here for
			// parity. Documented as known behavior, not a target for a JS-only fix.
			//
			// experimentMatches() folds holdoutSetMatches() into its cache-validity check, so ANY
			// change to an experiment's applicable-holdout set — even adding a holdout that does not
			// end up suppressing the unit — invalidates the cached assignment and forces a full
			// rebuild via _assign(), which starts the new Assignment with exposed: false regardless
			// of whether the resolved variant/suppression outcome actually changed. If the covered
			// experiment had already fired its own exposure before the refresh, the next treatment()
			// call fires it again. java-sdk has the identical gap: the covered-experiment side of
			// this exact scenario is untested there for the non-override path, but the override path
			// has an equivalent, explicitly-asserted duplicate (see
			// holdoutBecomingApplicableAfterRefreshStillFiresForOverriddenExperiment in
			// ContextHoldoutTest.java), governed by the same experimentMatches/holdoutSetMatches
			// mechanism.
			it("duplicates the covered experiment's own exposure when a refresh adds a non-suppressing holdout to an already-exposed experiment", (done) => {
				const baseExperiment = {
					id: 1,
					name: "exp_holdout_added_non_suppressing",
					iteration: 1,
					unitType: "session_id",
					seedHi: 100,
					seedLo: 200,
					split: [0.5, 0.5],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 1,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: null },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
				};

				const initialResponse = buildHoldoutResponse([baseExperiment], []);

				const context = new Context(sdk, contextOptions, contextParams, initialResponse);

				// Fires the covered experiment's own exposure — no holdout coverage yet.
				expect(context.treatment("exp_holdout_added_non_suppressing")).toEqual(1);
				expect(context.pending()).toEqual(1);

				const nonSuppressingHoldout = {
					id: 11,
					name: "holdout_non_suppressing",
					iteration: 1,
					unitType: "session_id",
					seedHi: 13,
					seedLo: 111,
					// This unit always lands in variant 1 of this holdout, which never holds out a
					// full-on-variant-1 experiment (isHeldOutBy only suppresses on variant 0, or
					// variant 1 of a 3-arm holdout when fullOnVariant === 0).
					split: [0.0, 1.0],
					trafficSeedHi: 0,
					trafficSeedLo: 0,
					trafficSplit: [0, 1],
					fullOnVariant: 0,
					applications: [],
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: null },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
					holdoutType: "full",
				};

				const refreshedResponse = buildHoldoutResponse(
					[{ ...baseExperiment, holdoutIds: [11] }],
					[nonSuppressingHoldout]
				);

				provider.getContextData.mockReturnValue(Promise.resolve(refreshedResponse));

				context.refresh().then(() => {
					// Known limitation: the covered experiment's outcome hasn't changed (still
					// variant 1, still not suppressed), but the holdout-set change alone forces a
					// rebuild that re-fires its own exposure.
					expect(context.treatment("exp_holdout_added_non_suppressing")).toEqual(1);

					publisher.publish.mockReturnValue(Promise.resolve());

					context.publish().then(() => {
						const exposures = publisher.publish.mock.calls[0][0].exposures;
						const ownExposures = exposures.filter((e) => e.name === "exp_holdout_added_non_suppressing");

						expect(ownExposures).toHaveLength(2);

						const holdoutExposures = exposures.filter((e) => e.name === "holdout_non_suppressing");
						expect(holdoutExposures).toHaveLength(1);

						done();
					});
				});
			});
		});

		describe("holdouts: error handling", () => {
			// _queueExposure must append to the publish queue and increment pending() BEFORE calling
			// the (user-supplied) eventLogger. A throwing eventLogger is isolated by _logEvent itself
			// (it never propagates — see _logEvent's doc comment), so this only verifies the exposure
			// is queued regardless of the logger throwing.
			it("keeps a queued exposure even when the eventLogger throws while reporting it", () => {
				const throwingEventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "exposure") {
						throw new Error("logger boom");
					}
				});

				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_holdout_throwing_logger",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0, 1],
							fullOnVariant: 1,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
						},
					],
					[]
				);

				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger: throwingEventLogger },
					contextParams,
					response
				);

				expect(() => context.treatment("exp_holdout_throwing_logger")).not.toThrow();

				// The exposure was appended and counted before the logger ran, and the logger's throw
				// was isolated by _logEvent, so it is not lost.
				expect(context.pending()).toEqual(1);
			});

			// With N applicable holdouts there are up to N+1 independent exposure-firing attempts per
			// call (the covered experiment's own, plus one per holdout). A throwing eventLogger on any
			// of them is isolated by _logEvent (it never propagates), so every attempt must still run
			// and queue its own exposure regardless of the logger throwing on an earlier one.
			it("queues every exposure even when the eventLogger throws while reporting each one", () => {
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure") {
						throw new Error(`boom for ${data.name}`);
					}
				});

				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_holdout_multi_error",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0, 1],
							fullOnVariant: 1,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [11, 12],
						},
					],
					[
						{
							id: 11,
							name: "holdout_multi_error_a",
							iteration: 1,
							unitType: "session_id",
							seedHi: 1,
							seedLo: 111,
							split: [0.0, 1.0],
							trafficSeedHi: 0,
							trafficSeedLo: 0,
							trafficSplit: [0, 1],
							fullOnVariant: 0,
							applications: [],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutType: "full",
						},
						{
							id: 12,
							name: "holdout_multi_error_b",
							iteration: 1,
							unitType: "session_id",
							seedHi: 2,
							seedLo: 222,
							split: [0.0, 1.0],
							trafficSeedHi: 0,
							trafficSeedLo: 0,
							trafficSplit: [0, 1],
							fullOnVariant: 0,
							applications: [],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutType: "full",
						},
					]
				);

				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);

				expect(() => context.treatment("exp_holdout_multi_error")).not.toThrow();

				const exposureCalls = eventLogger.mock.calls.filter((c) => c[1] === "exposure");
				expect(exposureCalls.map((c) => c[2].name).sort()).toEqual(
					["exp_holdout_multi_error", "holdout_multi_error_a", "holdout_multi_error_b"].sort()
				);

				// All three exposures were queued despite all three throwing while reporting.
				expect(context.pending()).toEqual(3);
			});

			// A throwing eventLogger (for both "exposure" and "error" events) is isolated by
			// _logEvent/_logError themselves (neither ever propagates — see their doc comments), so it
			// must not interrupt exposure processing: it must not prevent the holdout loop from running
			// after the covered experiment's own exposure is reported, and both exposures must still
			// be queued.
			it("does not let a throwing error-event logger interrupt exposure processing", () => {
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure") {
						throw new Error(`exposure boom for ${data.name}`);
					}
					if (eventName === "error") {
						throw new Error("error-handler boom");
					}
				});

				const response = buildHoldoutResponse(
					[
						{
							id: 1,
							name: "exp_holdout_throwing_error_logger",
							iteration: 1,
							unitType: "session_id",
							seedHi: 100,
							seedLo: 200,
							split: [0.5, 0.5],
							trafficSeedHi: 1,
							trafficSeedLo: 2,
							trafficSplit: [0, 1],
							fullOnVariant: 1,
							applications: [{ name: "website" }],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutIds: [11],
						},
					],
					[
						{
							id: 11,
							name: "holdout_throwing_error_logger",
							iteration: 1,
							unitType: "session_id",
							seedHi: 1,
							seedLo: 111,
							split: [0.0, 1.0],
							trafficSeedHi: 0,
							trafficSeedLo: 0,
							trafficSplit: [0, 1],
							fullOnVariant: 0,
							applications: [],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: null },
							],
							audience: null,
							audienceStrict: false,
							customFieldValues: null,
							holdoutType: "full",
						},
					]
				);

				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);

				expect(() => context.treatment("exp_holdout_throwing_error_logger")).not.toThrow();

				const exposureCalls = eventLogger.mock.calls.filter((c) => c[1] === "exposure");
				expect(exposureCalls.map((c) => c[2].name).sort()).toEqual(
					["exp_holdout_throwing_error_logger", "holdout_throwing_error_logger"].sort()
				);

				expect(context.pending()).toEqual(2);
			});
		});

		describe("holdouts: variable resolution", () => {
			// Ported from java-sdk's getVariableAssignment (Context.java:1332-1373). A suppressed
			// experiment must never win variable-key resolution over one that is genuinely
			// assigned/overridden, but it must still be usable as a fallback: a held-out unit reads
			// the experiment's own control-variant value, not the caller's default, so it stays
			// indistinguishable from a control unit for variable resolution purposes.
			const holdoutVarExperiment = (over) => ({
				id: 1,
				name: "exp_holdout_var",
				iteration: 1,
				unitType: "session_id",
				seedHi: 100,
				seedLo: 200,
				split: [0.5, 0.5],
				trafficSeedHi: 1,
				trafficSeedLo: 2,
				trafficSplit: [0, 1],
				fullOnVariant: 0,
				applications: [{ name: "website" }],
				variants: [
					{ name: "A", config: JSON.stringify({ "button.color": "CONTROL_GREY" }) },
					{ name: "B", config: JSON.stringify({ "button.color": "TREATMENT_GREEN" }) },
				],
				audience: null,
				audienceStrict: false,
				customFieldValues: null,
				holdoutIds: [11],
				...over,
			});

			const alwaysHoldsOut = (over) => ({
				id: 11,
				name: "holdout_var",
				iteration: 1,
				unitType: "session_id",
				seedHi: 13,
				seedLo: 111,
				split: [1.0, 0.0],
				trafficSeedHi: 0,
				trafficSeedLo: 0,
				trafficSplit: [0, 1],
				fullOnVariant: 0,
				applications: [],
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: null },
				],
				audience: null,
				audienceStrict: false,
				customFieldValues: null,
				holdoutType: "full",
				...over,
			});

			it("variableValue() returns the control-variant value (not the caller default) for a held-out unit, and still fires the holdout's own exposure", () => {
				const response = buildHoldoutResponse([holdoutVarExperiment({})], [alwaysHoldsOut({})]);
				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.treatment("exp_holdout_var")).toEqual(0);
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("CONTROL_GREY");
				expect(context.pending()).toEqual(1);
			});

			it("peekVariableValue() returns the control-variant value for a held-out unit without triggering any exposure", () => {
				const response = buildHoldoutResponse([holdoutVarExperiment({})], [alwaysHoldsOut({})]);
				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.peekVariableValue("button.color", "APP_FALLBACK")).toEqual("CONTROL_GREY");
				expect(context.pending()).toEqual(0);
			});

			it("a genuinely assigned experiment still wins variable-key resolution over a suppressed one sharing the same key", () => {
				const winningExperiment = {
					id: 2,
					name: "exp_holdout_var_winner",
					iteration: 1,
					unitType: "session_id",
					seedHi: 300,
					seedLo: 400,
					split: [0, 1],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 1,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "WINNER_BLUE" }) },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
				};

				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), winningExperiment],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_BLUE");
			});

			it("returns the caller default when every candidate for the key is suppressed but none defines the key on its held-out variant", () => {
				const noKeyOnControlExperiment = holdoutVarExperiment({
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "TREATMENT_GREEN" }) },
					],
				});

				const response = buildHoldoutResponse([noKeyOnControlExperiment], [alwaysHoldsOut({})]);
				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("APP_FALLBACK");
			});

			// Ported from java's getVariableAssignment (Context.java:1362-1364): java pins the whole
			// first-encountered suppressed Assignment as the fallback and only checks the key on it
			// afterwards — it never skips past a suppressed candidate lacking the key to consider a
			// later one that has it. An earlier suppressed candidate without the key must produce the
			// caller's default, not a later suppressed candidate's value.
			it("an earlier suppressed candidate without the key blocks a later suppressed candidate that has it (java's ordering)", () => {
				const firstSuppressed = holdoutVarExperiment({
					id: 1,
					name: "exp_holdout_var_first",
					// Held out -> forced to variant 0 (control), which does NOT define the key.
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "FIRST_TREATMENT" }) },
					],
				});

				const secondSuppressed = holdoutVarExperiment({
					id: 2,
					name: "exp_holdout_var_second",
					// Held out -> forced to variant 0 (control), which DOES define the key.
					variants: [
						{ name: "A", config: JSON.stringify({ "button.color": "SECOND_CONTROL" }) },
						{ name: "B", config: null },
					],
				});

				const response = buildHoldoutResponse([firstSuppressed, secondSuppressed], [alwaysHoldsOut({})]);
				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("APP_FALLBACK");
			});

			const winnerAfterHoldout = (over) => ({
				...holdoutVarExperiment({}),
				id: 2,
				name: "exp_holdout_var_later_winner",
				split: [0, 1],
				fullOnVariant: 1,
				holdoutIds: null,
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: JSON.stringify({ "button.color": "WINNER_AFTER_HOLDOUT" }) },
				],
				...over,
			});

			// A throwing eventLogger for the first candidate's holdout exposure is isolated by _logEvent,
			// so the loop still reaches the later winner and exposes it.
			it("a throwing eventLogger for one candidate does not stop the loop from reaching and exposing the winner", () => {
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure" && data.name === "holdout_var") {
						throw new Error("boom");
					}
				});

				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), winnerAfterHoldout({})],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");

				const exposureCalls = eventLogger.mock.calls.filter((c) => c[1] === "exposure");
				expect(exposureCalls.map((c) => c[2].name)).toEqual(["holdout_var", "exp_holdout_var_later_winner"]);
				expect(context.pending()).toEqual(2);
			});

			// A logger that finalizes from a holdout's exposure callback must still send the winner:
			// every exposure of the read is queued before any user callback runs.
			it("sends the winner when an exposure callback finalizes the context mid-read", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure" && data.name === "holdout_var" && finalizing === undefined) {
						finalizing = ctx.finalize();
					}
				});

				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), winnerAfterHoldout({})],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				await finalizing;

				expect(context.isFinalized()).toBe(true);
				expect(context.pending()).toEqual(0);
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0];
				expect(published.exposures.map((e) => e.name)).toEqual(["holdout_var", "exp_holdout_var_later_winner"]);
			});

			it("queues no extra callbacks when a callback re-reads an already exposed key", () => {
				const names = [];
				let nested = false;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					names.push(data.name);
					if (!nested) {
						nested = true;
						ctx.variableValue("button.color", "APP_FALLBACK");
					}
				});
				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), winnerAfterHoldout({})],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				expect(names).toEqual(["holdout_var", "exp_holdout_var_later_winner"]);
				expect(context.pending()).toEqual(2);
			});

			// An attribute getter is user code that can re-enter variableValue() mid-read; the nested read
			// must not release the outer read's deferral before the outer winner is queued.
			it("keeps deferring when an attribute getter re-enters variableValue() mid-read", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let reentered = false;
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "exposure" && finalizing === undefined) finalizing = ctx.finalize();
				});
				const strictFirst = {
					...holdoutVarExperiment({}),
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
				};
				const other = {
					...winnerAfterHoldout({}),
					id: 3,
					name: "exp_other_key",
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "other.key": "OTHER" }) },
					],
				};
				const response = buildHoldoutResponse([strictFirst, winnerAfterHoldout({}), other], []);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						if (!reentered) {
							reentered = true;
							context.variableValue("other.key", "D");
						}
						return "free";
					},
				});
				context.attribute("user", user);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				await finalizing;
				expect(context.pending()).toEqual(0);
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0];
				expect(published.exposures.map((e) => e.name)).toEqual([
					"exp_other_key",
					"exp_holdout_var_later_winner",
				]);
			});

			it("creates no deferred list and arms no timer on a warmed read", () => {
				const response = buildHoldoutResponse([winnerAfterHoldout({})], []);
				const context = new Context(sdk, { ...contextOptions, publishDelay: 100 }, contextParams, response);
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				clearTimeout(context._publishTimeout);
				context._publishTimeout = undefined;
				const schedule = jest.spyOn(context, "_setTimeout");
				const lists = [];
				let deferredLogs;
				Object.defineProperty(context, "_deferredLogs", {
					configurable: true,
					get: () => deferredLogs,
					set: (value) => {
						if (value !== undefined) lists.push(value);
						deferredLogs = value;
					},
				});
				for (let i = 0; i < 5; i++) context.variableValue("button.color", "APP_FALLBACK");
				expect(lists).toEqual([]);
				expect(schedule).not.toHaveBeenCalled();
			});

			it("replays a read's exposure and error callbacks in the order they were raised", () => {
				const events = [];
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure") events.push(`exposure:${data.name}`);
					if (eventName === "error") events.push("error");
				});
				const strictSecond = {
					...holdoutVarExperiment({}),
					id: 2,
					name: "exp_strict_second",
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
				};
				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), strictSecond, winnerAfterHoldout({ id: 3 })],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("getter boom");
					},
				});
				context.attribute("user", user);
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				expect(events).toEqual(["exposure:holdout_var", "error", "exposure:exp_holdout_var_later_winner"]);
			});

			it("arms no publish timer when a read raises only an error", () => {
				const strictOnly = {
					...holdoutVarExperiment({}),
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
				};
				const context = new Context(
					sdk,
					{ ...contextOptions, publishDelay: 100, eventLogger: jest.fn() },
					contextParams,
					buildHoldoutResponse([strictOnly], [])
				);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("getter boom");
					},
				});
				context.attribute("user", user);
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("APP_FALLBACK");
				expect(context.pending()).toEqual(0);
				expect(context._publishTimeout).toBeUndefined();
			});

			it("sends a treatment's holdout exposure when its exposure callback finalizes", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "exposure" && finalizing === undefined) finalizing = ctx.finalize();
				});
				const covered = { ...winnerAfterHoldout({}), holdoutIds: [11] };
				const neverHolds = alwaysHoldsOut({ split: [0, 1] });
				const response = buildHoldoutResponse([covered], [neverHolds]);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				expect(context.treatment("exp_holdout_var_later_winner")).toBe(1);
				await finalizing;
				expect(context.pending()).toEqual(0);
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0];
				expect(published.exposures.map((e) => e.name).sort()).toEqual(
					["exp_holdout_var_later_winner", "holdout_var"].sort()
				);
			});

			it("reports a nested treatment() exposure raised from an exposure callback", () => {
				const names = [];
				let nested = false;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					names.push(data.name);
					if (!nested) {
						nested = true;
						ctx.treatment("exp_holdout_var_later_winner");
					}
				});
				const covered = { ...winnerAfterHoldout({ id: 3, name: "exp_covered" }), holdoutIds: [11] };
				const neverHolds = alwaysHoldsOut({ split: [0, 1] });
				const response = buildHoldoutResponse([covered, winnerAfterHoldout({})], [neverHolds]);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				context.treatment("exp_covered");
				expect(names).toEqual(["exp_covered", "holdout_var", "exp_holdout_var_later_winner"]);
				expect(context._deferredLogs).toBeUndefined();
				expect(context.pending()).toEqual(3);
			});

			it("keeps a read's deferral when an attribute getter calls treatment() mid-read", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let finalizing;
				let reentered = false;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "exposure" && finalizing === undefined) finalizing = ctx.finalize();
				});
				const strictFirst = {
					...holdoutVarExperiment({}),
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
				};
				const plain = {
					...winnerAfterHoldout({}),
					id: 3,
					name: "exp_plain",
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: null },
					],
				};
				const response = buildHoldoutResponse(
					[strictFirst, winnerAfterHoldout({}), plain],
					[alwaysHoldsOut({ split: [0, 1] })]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						if (!reentered) {
							reentered = true;
							context.treatment("exp_plain");
						}
						return "free";
					},
				});
				context.attribute("user", user);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				await finalizing;
				expect(context.pending()).toEqual(0);
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0];
				expect(published.exposures.map((e) => e.name)).toEqual([
					"exp_plain",
					"holdout_var",
					"exp_holdout_var_later_winner",
				]);
			});

			it("logs callbacks in queue order when a replayed callback reads another key", () => {
				const names = [];
				let nested = false;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					names.push(data.name);
					if (!nested) {
						nested = true;
						ctx.variableValue("other.key", "D");
					}
				});
				const other = {
					...winnerAfterHoldout({}),
					id: 3,
					name: "exp_other_key",
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "other.key": "OTHER" }) },
					],
				};
				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), winnerAfterHoldout({}), other],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				expect(names).toEqual(context._exposures.map((e) => e.name));
				expect(names).toEqual(["holdout_var", "exp_holdout_var_later_winner", "exp_other_key"]);
			});

			it("walks each visited candidate's holdouts once per read", () => {
				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), { ...winnerAfterHoldout({}), holdoutIds: [12] }],
					[alwaysHoldsOut({}), alwaysHoldsOut({ id: 12, name: "holdout_never", split: [0, 1] })]
				);
				const context = new Context(sdk, contextOptions, contextParams, response);
				const walk = jest.spyOn(context, "_triggerApplicableHoldoutExposures");
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				expect(walk).toHaveBeenCalledTimes(2);
			});

			it("returns the default for an unindexed key without assigning any experiment", () => {
				const response = buildHoldoutResponse([winnerAfterHoldout({})], []);
				const context = new Context(sdk, contextOptions, contextParams, response);
				const assign = jest.spyOn(context, "_assign");
				expect(context.variableValue("not.indexed", "APP_FALLBACK")).toEqual("APP_FALLBACK");
				expect(context.peekVariableValue("not.indexed", "APP_FALLBACK")).toEqual("APP_FALLBACK");
				expect(assign).not.toHaveBeenCalled();
				expect(context._deferredLogs).toBeUndefined();
			});

			it("walks a warmed shared key's candidates without an array iterator", () => {
				const response = buildHoldoutResponse([holdoutVarExperiment({}), winnerAfterHoldout({})], []);
				const context = new Context(sdk, contextOptions, contextParams, response);
				const first = context.variableValue("button.color", "D");
				expect(first).not.toEqual("D");
				const iterator = Array.prototype[Symbol.iterator];
				let walks = 0;
				let value;
				let peeked;
				try {
					// eslint-disable-next-line no-extend-native
					Array.prototype[Symbol.iterator] = function () {
						walks++;
						return iterator.call(this);
					};
					value = context.variableValue("button.color", "D");
					peeked = context.peekVariableValue("button.color", "D");
				} finally {
					// eslint-disable-next-line no-extend-native
					Array.prototype[Symbol.iterator] = iterator;
				}
				expect([value, peeked, walks]).toEqual([first, first, 0]);
			});

			it("arms the timer for an exposure first queued from a replayed error callback", () => {
				const strict = {
					...holdoutVarExperiment({}),
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
				};
				const other = {
					...winnerAfterHoldout({}),
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: '{"other.key":"OTHER"}' },
					],
				};
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "error") ctx.variableValue("other.key", "D");
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, publishDelay: 100, eventLogger },
					contextParams,
					buildHoldoutResponse([strict, other], [])
				);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("boom");
					},
				});
				context.attribute("user", user);
				expect(context.variableValue("button.color", "D")).toBe("D");
				expect(context.pending()).toBe(1);
				expect(context._publishTimeout).toBeDefined();
				clearTimeout(context._publishTimeout);
			});

			it("does not feed error-observer errors into the replay queue forever", () => {
				let count = 0;
				const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
				try {
					const eventLogger = jest.fn((ctx, eventName) => {
						if (eventName === "exposure" || eventName === "error") {
							if (++count < 50000) {
								ctx.attribute("observer.seq", count);
								ctx.variableValue("error.key", "D");
							}
						}
					});
					const experiment = winnerAfterHoldout({
						customFieldValues: [{ name: "bad", type: "future", value: "x" }],
					});
					const context = new Context(
						sdk,
						{ ...contextOptions, eventLogger },
						contextParams,
						buildHoldoutResponse(
							[
								experiment,
								{
									...holdoutVarExperiment({}),
									id: 4,
									name: "error_exp",
									holdoutIds: null,
									audienceStrict: true,
									audience: JSON.stringify({
										filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }],
									}),
									variants: [
										{ name: "A", config: null },
										{ name: "B", config: '{"error.key":1}' },
									],
								},
							],
							[]
						)
					);
					const user = {};
					Object.defineProperty(user, "plan", {
						get() {
							throw new Error("observer getter");
						},
					});
					context.attribute("user", user);
					expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
					expect(count).toBeLessThan(2000);
					expect(context._deferredLogs).toBeUndefined();
				} finally {
					consoleError.mockRestore();
				}
			});

			it("delivers every callback of finite exposure feedback", () => {
				let count = 0;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "exposure" && ++count < 100) ctx.variableValue("button.color", "D");
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([winnerAfterHoldout({})], [])
				);
				context.customAssignment("exp_holdout_var_later_winner", 0);
				expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
				expect(count).toBe(100);
				expect(context.pending()).toBe(100);
				expect(context._deferredLogs).toBeUndefined();
				expect(context._deferringLogs).toBe(false);
			});

			it("returns from unbounded exposure feedback when the clock advances on every callback", () => {
				let count = 0;
				let now = timeOrigin;
				Date.now.mockImplementation(() => now);
				const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
				try {
					const eventLogger = jest.fn((ctx, eventName) => {
						if (eventName !== "exposure") return;
						now += 2;
						if (++count < 50000) ctx.variableValue("button.color", "D");
					});
					const context = new Context(
						sdk,
						{ ...contextOptions, eventLogger },
						contextParams,
						buildHoldoutResponse([winnerAfterHoldout({})], [])
					);
					context.customAssignment("exp_holdout_var_later_winner", 0);
					expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
					expect(count).toBeLessThan(2000);
					expect(context._deferringLogs).toBe(false);
				} finally {
					consoleError.mockRestore();
				}
			});

			it("reports a re-exposure whose flags differ within the same drain", () => {
				const reported = [];
				const strict = {
					...winnerAfterHoldout({}),
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "plan" }, { value: "pro" }] }] }),
				};
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					reported.push(data.audienceMismatch);
					if (reported.length === 1) {
						ctx.attribute("plan", "pro");
						ctx.treatment("exp_holdout_var_later_winner");
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([strict], [])
				);
				context.treatment("exp_holdout_var_later_winner");
				expect(reported).toEqual([true, false]);
				expect(context.pending()).toBe(2);
			});

			it("reports an error raised inside an error callback", () => {
				const errors = [];
				const strict = (id, experimentName, key) => ({
					...holdoutVarExperiment({}),
					id,
					name: experimentName,
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ [key]: 1 }) },
					],
				});
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "error") return;
					errors.push(data.message);
					if (errors.length === 1) {
						ctx.attribute("seq", 1);
						ctx.variableValue("second.key", "D");
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([strict(1, "e_first", "first.key"), strict(2, "e_second", "second.key")], [])
				);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("getter boom");
					},
				});
				context.attribute("user", user);
				expect(context.variableValue("first.key", "D")).toBe("D");
				expect(errors).toHaveLength(2);
			});

			const feedbackDepths = (limit) => {
				let depth = 0;
				const depths = [];
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName !== "exposure") return;
					depths.push(++depth);
					try {
						if (depths.length < limit) ctx.variableValue("button.color", "D");
					} finally {
						depth--;
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([winnerAfterHoldout({})], [])
				);
				context.customAssignment("exp_holdout_var_later_winner", 0);
				expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
				return depths;
			};

			it("keeps finite feedback within the replay rounds at depth 1", () => {
				expect(feedbackDepths(31)).toEqual(Array(31).fill(1));
			});

			it("runs treatment() feedback inline once the replay rounds are spent", () => {
				let depth = 0;
				const depths = [];
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName !== "exposure") return;
					depths.push(++depth);
					try {
						if (depths.length < 40) ctx.treatment("exp_holdout_var_later_winner");
					} finally {
						depth--;
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([winnerAfterHoldout({})], [])
				);
				context.customAssignment("exp_holdout_var_later_winner", 0);
				context.treatment("exp_holdout_var_later_winner");
				expect(depths).toEqual([...Array(32).fill(1), 2, 3, 4, 5, 6, 7, 8, 9]);
			});

			it("defers again in a later read after a replay spent its rounds", () => {
				let depth = 0;
				let limit = 40;
				const depths = [];
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName !== "exposure") return;
					depths.push(++depth);
					try {
						if (depths.length < limit) ctx.variableValue("button.color", "D");
					} finally {
						depth--;
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([winnerAfterHoldout({})], [])
				);
				context.customAssignment("exp_holdout_var_later_winner", 0);
				expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
				depths.length = 0;
				limit = 10;
				expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
				expect(depths).toEqual(Array(10).fill(1));
			});

			it("sends the winner when a later read finalizes after a replay spent its rounds", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let mode = "loop";
				let count = 0;
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					if (mode === "loop") {
						if (++count < 40) ctx.variableValue("loop.key", "D");
					} else if (data.name === "holdout_var" && finalizing === undefined) {
						finalizing = ctx.finalize();
					}
				});
				const loop = {
					...winnerAfterHoldout({}),
					id: 3,
					name: "exp_loop",
					variants: [
						{ name: "A", config: JSON.stringify({ "loop.key": "A" }) },
						{ name: "B", config: JSON.stringify({ "loop.key": "B" }) },
					],
				};
				const response = buildHoldoutResponse(
					[holdoutVarExperiment({}), winnerAfterHoldout({}), loop],
					[alwaysHoldsOut({})]
				);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				context.customAssignment("exp_loop", 0);
				expect(context.variableValue("loop.key", "D")).toBe("B");
				expect(count).toBe(40);
				mode = "finalize";
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				await finalizing;
				expect(context.pending()).toEqual(0);
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0];
				expect(published.exposures.map((e) => e.name).filter((n) => n !== "exp_loop")).toEqual([
					"holdout_var",
					"exp_holdout_var_later_winner",
				]);
			});

			it.each([30, 31, 32, 33, 40])(
				"sends a read's whole exposure batch when its logger finalizes after %i feedback callbacks",
				async (chain) => {
					publisher.publish.mockReturnValue(Promise.resolve());
					let count = 0;
					let finalizing;
					const eventLogger = jest.fn((ctx, eventName, data) => {
						if (eventName !== "exposure") return;
						if (data.name === "exp_loop") {
							if (++count < chain) ctx.variableValue("loop.key", "D");
							else if (count === chain) ctx.variableValue("button.color", "APP_FALLBACK");
						} else if (data.name === "holdout_var" && finalizing === undefined) {
							finalizing = ctx.finalize();
						}
					});
					const loop = {
						...winnerAfterHoldout({}),
						id: 3,
						name: "exp_loop",
						variants: [
							{ name: "A", config: JSON.stringify({ "loop.key": "A" }) },
							{ name: "B", config: JSON.stringify({ "loop.key": "B" }) },
						],
					};
					const response = buildHoldoutResponse(
						[holdoutVarExperiment({}), winnerAfterHoldout({}), loop],
						[alwaysHoldsOut({})]
					);
					const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
					context.customAssignment("exp_loop", 0);
					expect(context.variableValue("loop.key", "D")).toBe("B");
					await finalizing;
					expect(context.isFinalized()).toBe(true);
					expect(context.pending()).toBe(0);
					const sent = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0].exposures;
					expect(sent.map((e) => e.name).filter((n) => n !== "exp_loop")).toEqual([
						"holdout_var",
						"exp_holdout_var_later_winner",
					]);
				}
			);

			it("bounds the callbacks a replay retains when each callback raises two more", () => {
				const strict = (id, experimentName, key) => ({
					...holdoutVarExperiment({}),
					id,
					name: experimentName,
					holdoutIds: null,
					split: [0, 1],
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ [key]: 1 }) },
					],
				});
				let count = 0;
				let errors = 0;
				let maxRetained = 0;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName !== "exposure" && eventName !== "error") return;
					if (eventName === "error") errors++;
					maxRetained = Math.max(maxRetained, ctx._deferredLogs ? ctx._deferredLogs.length : 0);
					if (++count > 2500) return;
					ctx.attribute("a", count);
					ctx.variableValue("e1.key", "D");
					ctx.attribute("b", count);
					ctx.variableValue("e2.key", "D");
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse(
						[winnerAfterHoldout({}), strict(5, "e1", "e1.key"), strict(6, "e2", "e2.key")],
						[]
					)
				);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("boom");
					},
				});
				context.attribute("user", user);
				// The feedback recurses past the stack, and the SDK logs the caught RangeError there. A real
				// console would format it with almost no stack left, which aborts the process on Node 22.23.
				// Compared by name, not instanceof: on node:24-alpine some of those RangeErrors come from
				// another realm (e.g. thrown inside Jest's own code) and are not instances of this one's.
				const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
				try {
					expect(context.variableValue("button.color", "D")).toBe("WINNER_AFTER_HOLDOUT");
					expect(consoleError.mock.calls.every(([e]) => e?.name === "RangeError")).toBe(true);
				} finally {
					consoleError.mockRestore();
				}
				// Without the callback budget each round doubles the held list until round 32.
				expect(errors).toBeGreaterThan(2048);
				expect(maxRetained).toBeLessThanOrEqual(1024);
				expect(context._deferredLogs).toBeUndefined();
			});

			const cutoffResponse = () =>
				buildHoldoutResponse(
					[
						{
							...holdoutVarExperiment({}),
							name: "exp_held",
							variants: [
								{ name: "A", config: JSON.stringify({ "cut.key": "CONTROL" }) },
								{ name: "B", config: JSON.stringify({ "cut.key": "T" }) },
							],
						},
						{
							...winnerAfterHoldout({}),
							name: "exp_win",
							holdoutIds: [12],
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: JSON.stringify({ "cut.key": "WIN" }) },
							],
						},
						{
							...winnerAfterHoldout({}),
							id: 3,
							name: "exp_loop",
							variants: [
								{ name: "A", config: JSON.stringify({ "loop.key": "A" }) },
								{ name: "B", config: JSON.stringify({ "loop.key": "B" }) },
							],
						},
					],
					[
						alwaysHoldsOut({ name: "holdout_a" }),
						alwaysHoldsOut({ id: 12, name: "holdout_b", split: [0, 1] }),
					]
				);

			const cutoff = async (chain, mode) => {
				publisher.publish.mockReturnValue(Promise.resolve());
				const callbacks = [];
				let count = 0;
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					if (data.name === "exp_loop") {
						if (++count < chain) ctx.variableValue("loop.key", "D");
						else if (count === chain) {
							if (mode === "treatment") ctx.treatment("exp_win");
							else ctx.variableValue("cut.key", "D");
						}
						return;
					}
					callbacks.push(data.name);
					if (finalizing === undefined) finalizing = ctx.finalize();
				});
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, cutoffResponse());
				context.customAssignment("exp_loop", 0);
				if (mode === "treatment") context.override("exp_win", 1);
				context.variableValue("loop.key", "D");
				await finalizing;
				const sent = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0].exposures
					.map((e) => e.name)
					.filter((n) => n !== "exp_loop");
				return { callbacks, sent, pending: context.pending() };
			};

			it.each([31, 32, 40])(
				"sends a treatment()'s whole batch when its logger finalizes after %i feedback callbacks",
				async (chain) => {
					const result = await cutoff(chain, "treatment");
					expect(result.sent).toEqual(["exp_win", "holdout_b"]);
					expect(result.pending).toBe(0);
				}
			);

			it.each([31, 32, 40])(
				"delivers every callback of a batch after %i feedback callbacks once, in queue order",
				async (chain) => {
					const result = await cutoff(chain, "variableValue");
					expect(result.callbacks).toEqual(["holdout_a", "holdout_b", "exp_win"]);
					expect(result.sent).toEqual(["holdout_a", "holdout_b", "exp_win"]);
				}
			);

			it("arms no publish timer for an error-only batch after the replay limit", () => {
				const strict = {
					...holdoutVarExperiment({}),
					name: "exp_strict",
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
					variants: [
						{ name: "A", config: JSON.stringify({ "s.key": "a" }) },
						{ name: "B", config: JSON.stringify({ "s.key": "b" }) },
					],
				};
				let errors = 0;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName !== "error" || ++errors > 40) return;
					ctx.attribute("n", errors);
					ctx.variableValue("s.key", "D");
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, publishDelay: 100000, eventLogger },
					contextParams,
					buildHoldoutResponse([strict], [])
				);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("boom");
					},
				});
				context.attribute("user", user);
				context.variableValue("s.key", "D");
				expect(errors).toBeGreaterThan(32);
				expect(context.pending()).toBe(0);
				expect(context._publishTimeout).toBeUndefined();
			});

			// A 1024-wide round: one callback fans out to 1,023 more reads. Every callback already waiting
			// is delivered in queue order before a read a callback makes; the read made from the last
			// waiting callback (the 1,024th delivered) runs once the callback budget is spent.
			it.each([
				[1023, 1],
				[1024, 2],
			])("keeps queue order up to the callback budget (%i callbacks)", (width, nestedDepth) => {
				const experiments = [];
				for (let i = 0; i <= width; i++) {
					experiments.push({
						...holdoutVarExperiment({}),
						id: 100 + i,
						name: `exp_w${i}`,
						holdoutIds: null,
						split: [0, 1],
						fullOnVariant: 1,
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: JSON.stringify({ [`w${i}`]: i }) },
						],
					});
				}
				const names = [];
				let depth = 0;
				let nestedAt;
				let exhaustedAt;
				let fanned = false;
				let nested = false;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					depth++;
					try {
						names.push(data.name);
						if (data.name === `exp_w${width}`) nestedAt = depth;
						if (!fanned) {
							fanned = true;
							for (let i = 1; i < width; i++) ctx.variableValue(`w${i}`, "D");
						} else if (!nested && data.name === `exp_w${width - 1}`) {
							nested = true;
							exhaustedAt = ctx._replayExhausted;
							ctx.variableValue(`w${width}`, "D");
						}
					} finally {
						depth--;
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse(experiments, [])
				);
				expect(context.variableValue("w0", "D")).toBe(0);
				expect(names.slice(0, width)).toEqual(Array.from({ length: width }, (_, i) => `exp_w${i}`));
				expect(names[width]).toBe(`exp_w${width}`);
				expect(nestedAt).toBe(nestedDepth);
				expect(exhaustedAt).toBe(width === 1024);
				expect(context.pending()).toBe(width + 1);
			});

			// 2,000 callbacks wait in one round, so the 1,024-callback budget is spent mid-round. A read made
			// from a callback before the cutoff, from the cutoff callback itself, or after it is delivered once
			// with everything else: the cutoff callback's own callbacks first, then the round's remaining ones,
			// then those earlier callbacks queued for the next round. After the cutoff, delivery is inline as in
			// 1.13.4, so a read made from a later callback runs right after it.
			it.each([
				[["exp_w5"], [2000]],
				[["exp_w1022"], [2000]],
				[["exp_w1023"], [1024]],
				[["exp_w1500"], [1501]],
				// Two extra reads, one queued before the cutoff and one from the cutoff callback: each is
				// delivered once, so the cutoff empties the next-round queue it has taken over.
				[
					["exp_w5", "exp_w1023"],
					[2001, 1024],
				],
			])(
				"delivers every callback when the budget runs out mid-round (extra reads from %j)",
				(triggers, positions) => {
					const width = 2000;
					const extra = triggers.map((_, k) => width + k);
					const experiments = [];
					for (let i = 0; i < width + extra.length; i++) {
						experiments.push({
							...holdoutVarExperiment({}),
							id: 100 + i,
							name: `exp_w${i}`,
							holdoutIds: null,
							split: [0, 1],
							fullOnVariant: 1,
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: JSON.stringify({ [`w${i}`]: i }) },
							],
						});
					}
					const names = [];
					let fanned = false;
					const pendingTriggers = new Map(triggers.map((trigger, k) => [trigger, extra[k]]));
					const eventLogger = jest.fn((ctx, eventName, data) => {
						if (eventName !== "exposure") return;
						names.push(data.name);
						if (!fanned) {
							fanned = true;
							for (let i = 1; i < width; i++) ctx.variableValue(`w${i}`, "D");
						} else if (pendingTriggers.has(data.name)) {
							const read = pendingTriggers.get(data.name);
							pendingTriggers.delete(data.name);
							ctx.variableValue(`w${read}`, "D");
						}
					});
					const context = new Context(
						sdk,
						{ ...contextOptions, eventLogger },
						contextParams,
						buildHoldoutResponse(experiments, [])
					);
					expect(context.variableValue("w0", "D")).toBe(0);
					const total = width + extra.length;
					expect(names).toHaveLength(total);
					expect(new Set(names).size).toBe(total);
					expect(extra.map((read) => names.indexOf(`exp_w${read}`))).toEqual(positions);
					expect(names.filter((n) => !extra.some((read) => n === `exp_w${read}`))).toEqual(
						Array.from({ length: width }, (_, i) => `exp_w${i}`)
					);
					expect(context.pending()).toBe(total);
					expect(context._deferredLogs).toBeUndefined();
				}
			);

			it("delivers a post-limit batch's error and exposure and arms the publish timer", () => {
				const strict = {
					...holdoutVarExperiment({}),
					name: "exp_strict",
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
					variants: [
						{ name: "A", config: JSON.stringify({ "s.key": "a" }) },
						{ name: "B", config: JSON.stringify({ "s.key": "b" }) },
					],
				};
				const plain = {
					...winnerAfterHoldout({}),
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "p.key": "P" }) },
					],
				};
				const events = [];
				let errors = 0;
				let done = false;
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure") events.push(`exposure:${data.name}`);
					if (eventName !== "error") return;
					if (++errors < 40) {
						ctx.attribute("n", errors);
						ctx.variableValue("s.key", "D");
					} else if (!done) {
						done = true;
						events.length = 0;
						ctx.attribute("n", errors);
						ctx.variableValue("s.key", "D");
						ctx.variableValue("p.key", "D");
					} else {
						events.push("error");
					}
				});
				const context = new Context(
					sdk,
					{ ...contextOptions, publishDelay: 100000, eventLogger },
					contextParams,
					buildHoldoutResponse([strict, plain], [])
				);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("boom");
					},
				});
				context.attribute("user", user);
				context.variableValue("s.key", "D");
				try {
					expect(events).toEqual(["error", "exposure:exp_holdout_var_later_winner"]);
					expect(context.pending()).toBe(1);
					expect(context._publishTimeout).toBeDefined();
				} finally {
					clearTimeout(context._publishTimeout);
				}
			});

			it("runs feedback callbacks inline once the replay rounds are spent", () => {
				expect(feedbackDepths(40)).toEqual([...Array(32).fill(1), 2, 3, 4, 5, 6, 7, 8, 9]);
			});

			const throwingPlan = (context) => {
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("getter boom");
					},
				});
				context.attribute("user", user);
			};
			const planAudience = JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] });

			it("sends a treatment()'s exposure when its own audience error callback finalizes", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "error" && finalizing === undefined) finalizing = ctx.finalize();
				});
				const audienced = { ...winnerAfterHoldout({}), audience: planAudience };
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse([audienced], [])
				);
				throwingPlan(context);
				expect(context.treatment("exp_holdout_var_later_winner")).toBe(1);
				await finalizing;
				expect(context.isFinalized()).toBe(true);
				expect(context.pending()).toBe(0);
				const sent = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0].exposures;
				expect(sent.map((e) => e.name)).toEqual(["exp_holdout_var_later_winner"]);
			});

			it.each(["direct", "post-limit"])(
				"sends a shared key's winner when a strict candidate's error callback finalizes (%s)",
				async (mode) => {
					publisher.publish.mockReturnValue(Promise.resolve());
					let count = 0;
					let finalizing;
					const eventLogger = jest.fn((ctx, eventName, data) => {
						if (eventName === "exposure" && data.name === "exp_loop") {
							if (++count < 40) ctx.variableValue("loop.key", "D");
							else ctx.variableValue("button.color", "APP_FALLBACK");
							return;
						}
						if (eventName === "error" && finalizing === undefined) finalizing = ctx.finalize();
					});
					const strict = {
						...holdoutVarExperiment({}),
						name: "exp_strict",
						holdoutIds: null,
						audienceStrict: true,
						audience: planAudience,
					};
					const loop = {
						...winnerAfterHoldout({}),
						id: 3,
						name: "exp_loop",
						variants: [
							{ name: "A", config: JSON.stringify({ "loop.key": "A" }) },
							{ name: "B", config: JSON.stringify({ "loop.key": "B" }) },
						],
					};
					const context = new Context(
						sdk,
						{ ...contextOptions, eventLogger },
						contextParams,
						buildHoldoutResponse([strict, winnerAfterHoldout({}), loop], [])
					);
					throwingPlan(context);
					if (mode === "direct") {
						expect(context.variableValue("button.color", "APP_FALLBACK")).toBe("WINNER_AFTER_HOLDOUT");
					} else {
						context.customAssignment("exp_loop", 0);
						expect(context.variableValue("loop.key", "D")).toBe("B");
					}
					await finalizing;
					expect(context.isFinalized()).toBe(true);
					expect(context.pending()).toBe(0);
					const sent = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0].exposures;
					expect(sent.map((e) => e.name)).toContain("exp_holdout_var_later_winner");
				}
			);

			it.each(["replay", "post-limit"])(
				"does not rearm the publish timer after a callback finalizes (%s)",
				async (mode) => {
					publisher.publish.mockReturnValue(Promise.resolve());
					let count = 0;
					let finalizing;
					const eventLogger = jest.fn((ctx, eventName, data) => {
						if (eventName !== "exposure") return;
						if (data.name === "exp_loop") {
							if (++count < 40) ctx.variableValue("loop.key", "D");
							else ctx.variableValue("button.color", "APP_FALLBACK");
							return;
						}
						if (finalizing === undefined) finalizing = ctx.finalize();
					});
					const loop = {
						...winnerAfterHoldout({}),
						id: 3,
						name: "exp_loop",
						variants: [
							{ name: "A", config: JSON.stringify({ "loop.key": "A" }) },
							{ name: "B", config: JSON.stringify({ "loop.key": "B" }) },
						],
					};
					const context = new Context(
						sdk,
						{ ...contextOptions, publishDelay: 100000, eventLogger },
						contextParams,
						buildHoldoutResponse([winnerAfterHoldout({}), loop], [])
					);
					if (mode === "replay") {
						expect(context.variableValue("button.color", "APP_FALLBACK")).toBe("WINNER_AFTER_HOLDOUT");
					} else {
						context.customAssignment("exp_loop", 0);
						expect(context.variableValue("loop.key", "D")).toBe("B");
					}
					await finalizing;
					expect(context.isFinalized()).toBe(true);
					expect(context.pending()).toBe(0);
					expect(context._publishTimeout).toBeUndefined();
				}
			);

			it("survives a logger that recurses past the stack and stays usable", () => {
				const depth = 6000;
				const experiments = [];
				for (let i = 0; i <= depth + 1; i++) {
					experiments.push({
						...holdoutVarExperiment({}),
						id: 100 + i,
						name: `exp_r${i}`,
						holdoutIds: null,
						split: [0, 1],
						fullOnVariant: 1,
						variants: [
							{ name: "A", config: null },
							{ name: "B", config: JSON.stringify({ [`r${i}`]: i }) },
						],
					});
				}
				let calls = 0;
				let recurse = true;
				const later = [];
				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName !== "exposure") return;
					if (!recurse) {
						later.push(data.name);
						return;
					}
					if (++calls < depth) ctx.treatment(`exp_r${calls}`);
				});
				const error = jest.spyOn(console, "error").mockImplementation(() => {});
				const context = new Context(
					sdk,
					{ ...contextOptions, eventLogger },
					contextParams,
					buildHoldoutResponse(experiments, [])
				);
				expect(() => context.treatment("exp_r0")).not.toThrow();
				expect(error.mock.calls.some(([e]) => e instanceof RangeError)).toBe(true);
				error.mockRestore();
				expect(context._deferringLogs).toBe(false);
				expect(context._replayExhausted).toBe(false);
				expect(context._deferredLogs).toBeUndefined();
				const queued = context.pending();
				recurse = false;
				expect(context.treatment(`exp_r${depth}`)).toBe(1);
				expect(context.variableValue(`r${depth + 1}`, "D")).toBe(depth + 1);
				expect(later).toEqual([`exp_r${depth}`, `exp_r${depth + 1}`]);
				expect(context.pending()).toBe(queued + 2);
			});

			it("schedules the publish timer after a variable read's deferred exposures", () => {
				const response = buildHoldoutResponse([winnerAfterHoldout({})], []);
				const context = new Context(sdk, { ...contextOptions, publishDelay: 100 }, contextParams, response);
				const schedule = jest.spyOn(context, "_setTimeout");
				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				expect(context.pending()).toEqual(1);
				expect(schedule).toHaveBeenCalled();
				expect(context._publishTimeout).toBeDefined();
				clearTimeout(context._publishTimeout);
			});

			it("defers an error callback raised mid-read so finalizing from it still sends the winner", async () => {
				publisher.publish.mockReturnValue(Promise.resolve());
				let finalizing;
				const eventLogger = jest.fn((ctx, eventName) => {
					if (eventName === "error" && finalizing === undefined) finalizing = ctx.finalize();
				});
				const strictFirst = {
					...holdoutVarExperiment({}),
					holdoutIds: null,
					audienceStrict: true,
					audience: JSON.stringify({ filter: [{ eq: [{ var: "user/plan" }, { value: "pro" }] }] }),
				};
				const response = buildHoldoutResponse([strictFirst, winnerAfterHoldout({})], []);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);
				const user = {};
				Object.defineProperty(user, "plan", {
					get() {
						throw new Error("getter boom");
					},
				});
				context.attribute("user", user);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_HOLDOUT");
				await finalizing;
				expect(context.isFinalized()).toBe(true);
				expect(context.pending()).toEqual(0);
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0];
				expect(published.exposures.map((e) => e.name)).toEqual(["exp_holdout_var_later_winner"]);
			});

			// peekVariableValue() picks the same first held-out fallback as variableValue() but never
			// triggers exposures, so it needs its own ordering regression test.
			it("peekVariableValue(): an earlier suppressed candidate without the key blocks a later suppressed candidate that has it", () => {
				const firstSuppressed = holdoutVarExperiment({
					id: 1,
					name: "exp_holdout_var_peek_first",
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "FIRST_TREATMENT" }) },
					],
				});

				const secondSuppressed = holdoutVarExperiment({
					id: 2,
					name: "exp_holdout_var_peek_second",
					variants: [
						{ name: "A", config: JSON.stringify({ "button.color": "SECOND_CONTROL" }) },
						{ name: "B", config: null },
					],
				});

				const response = buildHoldoutResponse([firstSuppressed, secondSuppressed], [alwaysHoldsOut({})]);
				const context = new Context(sdk, contextOptions, contextParams, response);

				expect(context.peekVariableValue("button.color", "APP_FALLBACK")).toEqual("APP_FALLBACK");
				expect(context.pending()).toEqual(0);
			});

			// A throwing eventLogger for an earlier candidate's exposure is isolated by _logEvent, so
			// a later candidate that genuinely wins must still resolve normally and still fire its own
			// exposure.
			it("resolves to a later winning candidate's value even after an earlier candidate's exposure logger throws", () => {
				const suppressedFirst = holdoutVarExperiment({
					id: 1,
					name: "exp_holdout_var_winner_after_throw",
					holdoutIds: [11],
				});

				const winningSecond = {
					id: 2,
					name: "exp_holdout_var_winner_after_throw_2",
					iteration: 1,
					unitType: "session_id",
					seedHi: 300,
					seedLo: 400,
					split: [0, 1],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 1,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "WINNER_AFTER_THROW" }) },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
				};

				const eventLogger = jest.fn((ctx, eventName, data) => {
					if (eventName === "exposure" && data.name === "holdout_var") {
						throw new Error("boom");
					}
				});

				const response = buildHoldoutResponse([suppressedFirst, winningSecond], [alwaysHoldsOut({})]);
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, response);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("WINNER_AFTER_THROW");

				// The winning candidate's own exposure still fired despite the earlier throw.
				const exposureCalls = eventLogger.mock.calls.filter((c) => c[1] === "exposure");
				expect(exposureCalls.map((c) => c[2].name)).toContain("exp_holdout_var_winner_after_throw_2");
			});

			// An override wins even when its selected variant omits the key; holdout fallback
			// must not replace it with another experiment's control value.
			it("returns the winning override default even when it is also held out", () => {
				const overriddenExperiment = {
					id: 1,
					name: "exp_holdout_var_overridden",
					iteration: 1,
					unitType: "session_id",
					seedHi: 100,
					seedLo: 200,
					split: [0.5, 0.5],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 0,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "OVERRIDE_SIBLING" }) },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
					holdoutIds: [11],
				};

				const genuinelySuppressedExperiment = {
					id: 2,
					name: "exp_holdout_var_genuinely_suppressed",
					iteration: 1,
					unitType: "session_id",
					seedHi: 300,
					seedLo: 400,
					split: [0.5, 0.5],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 0,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: JSON.stringify({ "button.color": "GENUINE_SUPPRESSED_CTRL" }) },
						{ name: "B", config: null },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
					holdoutIds: [12],
				};

				const secondHoldout = alwaysHoldsOut({ id: 12, name: "holdout_var_second" });

				const response = buildHoldoutResponse(
					[overriddenExperiment, genuinelySuppressedExperiment],
					[alwaysHoldsOut({}), secondHoldout]
				);
				const context = new Context(sdk, contextOptions, contextParams, response);
				context.override("exp_holdout_var_overridden", 0);

				expect(context.variableValue("button.color", "APP_FALLBACK")).toEqual("APP_FALLBACK");
				expect(context.pending()).toEqual(2);
			});

			// peekVariableValue() stops at the same override winner as variableValue() but never
			// triggers exposures, so it needs its own regression test.
			it("peekVariableValue(): returns the winning override default even when it is also held out", () => {
				const overriddenExperiment = {
					id: 1,
					name: "exp_holdout_var_peek_overridden",
					iteration: 1,
					unitType: "session_id",
					seedHi: 100,
					seedLo: 200,
					split: [0.5, 0.5],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 0,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: null },
						{ name: "B", config: JSON.stringify({ "button.color": "OVERRIDE_SIBLING" }) },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
					holdoutIds: [11],
				};

				const genuinelySuppressedExperiment = {
					id: 2,
					name: "exp_holdout_var_peek_genuinely_suppressed",
					iteration: 1,
					unitType: "session_id",
					seedHi: 300,
					seedLo: 400,
					split: [0.5, 0.5],
					trafficSeedHi: 1,
					trafficSeedLo: 2,
					trafficSplit: [0, 1],
					fullOnVariant: 0,
					applications: [{ name: "website" }],
					variants: [
						{ name: "A", config: JSON.stringify({ "button.color": "GENUINE_SUPPRESSED_CTRL" }) },
						{ name: "B", config: null },
					],
					audience: null,
					audienceStrict: false,
					customFieldValues: null,
					holdoutIds: [12],
				};

				const secondHoldout = alwaysHoldsOut({ id: 12, name: "holdout_var_peek_second" });

				const response = buildHoldoutResponse(
					[overriddenExperiment, genuinelySuppressedExperiment],
					[alwaysHoldsOut({}), secondHoldout]
				);
				const context = new Context(sdk, contextOptions, contextParams, response);
				context.override("exp_holdout_var_peek_overridden", 0);

				expect(context.peekVariableValue("button.color", "APP_FALLBACK")).toEqual("APP_FALLBACK");
				expect(context.pending()).toEqual(0);
			});
		});
	});

	describe("shared variable winner", () => {
		const shared = (id, split, config, over = {}) => ({
			...getContextResponse.experiments[0],
			id,
			name: `shared_${id}`,
			split,
			trafficSplit: [0, 1],
			variants: [
				{ name: "A", config: JSON.stringify(config) },
				{ name: "B", config: JSON.stringify({ shared: `value_${id}` }) },
			],
			...over,
		});

		it.each([0, 1])("keeps the first assigned experiment in arm %i, independent of key presence", (arm) => {
			const eventLogger = jest.fn();
			// Reverse payload order to test experiment-id precedence, not insertion order.
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
				experiments: [shared(2, [1, 0], { shared: "SECOND" }), shared(1, arm ? [0, 1] : [1, 0], {})],
			});
			const expected = arm ? "value_1" : "SENTINEL";
			expect(context.peekVariableValue("shared", "SENTINEL")).toBe(expected);
			expect(context.pending()).toBe(0);
			expect(eventLogger.mock.calls.filter((c) => c[1] === "exposure")).toEqual([]);
			expect(context.variableValue("shared", "SENTINEL")).toBe(expected);
			expect(context.variableValue("shared", "SENTINEL")).toBe(expected);
			expect(context.pending()).toBe(1);
			expect(eventLogger.mock.calls.filter((c) => c[1] === "exposure").map((c) => c[2])).toEqual([
				expect.objectContaining({ name: "shared_1", variant: arm, assigned: true }),
			]);
		});

		it.each([null, false, 0, ""])(
			"returns the present value %p rather than default or another experiment",
			(value) => {
				const context = new Context(sdk, contextOptions, contextParams, {
					experiments: [shared(1, [1, 0], { shared: value }), shared(2, [1, 0], { shared: "SECOND" })],
				});
				expect(context.peekVariableValue("shared", "SENTINEL")).toBe(value);
				expect(context.pending()).toBe(0);
				expect(context.variableValue("shared", "SENTINEL")).toBe(value);
				expect(context.pending()).toBe(1);
			}
		);

		it.each(["override", "rule"])("stops at a missing key when the first experiment wins by %s", (mode) => {
			const assignmentRules = JSON.stringify({
				rules: [{ name: "control", type: "assign", conditions: { value: true }, environments: [], variant: 0 }],
			});
			const context = new Context(sdk, contextOptions, contextParams, {
				experiments: [
					shared(1, [0, 1], {}, { trafficSplit: [1, 0], ...(mode === "rule" ? { assignmentRules } : {}) }),
					shared(2, [1, 0], { shared: "SECOND" }),
				],
			});
			if (mode === "override") context.override("shared_1", 0);
			expect(context.peekVariableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(context.pending()).toBe(0);
			expect(context.variableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(context.pending()).toBe(1);
		});

		describe("variables named like Object.prototype members", () => {
			const protoKeyed = (config) => ({
				...shared(1, [0, 1], {}),
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: JSON.stringify(config) },
				],
			});
			const keys = ["toString", "constructor", "hasOwnProperty", "__proto__", "valueOf"];
			// From JSON, as the payload arrives: a `__proto__:` literal key would set the prototype instead.
			const config = JSON.parse(
				'{"toString":"ts","constructor":0,"hasOwnProperty":false,"__proto__":"p","valueOf":null}'
			);

			it("creates a ready context and resolves each defined key", () => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [protoKeyed(config)] });
				expect(context.isReady()).toBe(true);
				expect(context.isFailed()).toBe(false);
				for (const key of keys) {
					expect(context.peekVariableValue(key, "SENTINEL")).toBe(config[key]);
					expect(context.variableValue(key, "SENTINEL")).toBe(config[key]);
				}
				expect(context.pending()).toBe(1);
			});

			it.each([null, "", "[]", "0", "false", '"string"', "null", '{"other":1}'])(
				"returns the default when the winner config %p does not define the key",
				(selectedConfig) => {
					const winner = { ...protoKeyed(config), split: [1, 0] };
					winner.variants = [{ name: "A", config: selectedConfig }, winner.variants[1]];
					const context = new Context(sdk, contextOptions, contextParams, { experiments: [winner] });
					for (const key of keys) {
						expect(context.peekVariableValue(key, "SENTINEL")).toBe("SENTINEL");
						expect(context.variableValue(key, "SENTINEL")).toBe("SENTINEL");
					}
					expect(context.pending()).toBe(1);
				}
			);

			it("treats a config defining only toString as prototype-keyed", () => {
				const winner = { ...protoKeyed({ toString: "T" }), split: [1, 0] };
				winner.variants = [
					{ name: "A", config: '{"other":1}' },
					{ name: "B", config: '{"toString":"T"}' },
				];
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [winner] });
				expect(context.peekVariableValue("toString", "SENTINEL")).toBe("SENTINEL");
				expect(context.variableValue("toString", "SENTINEL")).toBe("SENTINEL");
			});

			it.each(["override", "assigned", "custom"])(
				"follows a cached %s arm that a refresh removes and a later refresh restores",
				async (kind) => {
					const variants = [
						{ name: "A", config: '{"k":"a"}' },
						{ name: "B", config: '{"k":"b"}' },
						{ name: "C", config: '{"k":"c"}' },
					];
					const before = { ...shared(1, [0, 0, 1], {}), variants };
					const context = new Context(sdk, contextOptions, contextParams, { experiments: [before] });
					if (kind === "override") context.override("shared_1", 2);
					if (kind === "custom") context.customAssignment("shared_1", 2);
					expect(context.variableValue("k", "SENTINEL")).toBe("c");
					provider.getContextData.mockReturnValue(
						Promise.resolve({ experiments: [{ ...before, variants: variants.slice(0, 2), split: [0, 1] }] })
					);
					await context.refresh();
					expect(context.peekVariableValue("k", "SENTINEL")).toBe("SENTINEL");
					expect(context.variableValue("k", "SENTINEL")).toBe("SENTINEL");
					provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [before] }));
					await context.refresh();
					expect(context.peekVariableValue("k", "SENTINEL")).toBe("c");
					expect(context.variableValue("k", "SENTINEL")).toBe("c");
				}
			);

			it("keeps a retained unit's value and prototype keys across remove and restore refreshes", async () => {
				const before = {
					...shared(1, [0, 1], {}),
					variants: [
						{ name: "A", config: '{"k":"a1"}' },
						{ name: "B", config: '{"k":"OLD"}' },
					],
				};
				const plain = { ...shared(2, [0, 1], { other: 1 }), name: "plain" };
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [before, plain] });
				expect(context.variableValue("k", "SENTINEL")).toBe("OLD");
				expect(context.treatment("plain")).toBe(1);
				const removed = { ...before, variants: [before.variants[0]] };
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [removed, plain] }));
				await context.refresh();
				expect(context.variableValue("k", "SENTINEL")).toBe("SENTINEL");
				const restored = {
					...before,
					variants: [
						{ name: "A", config: '{"k":"a1"}' },
						{
							name: "B",
							config: '{"k":"NEW","valueOf":"V","toString":"T","constructor":"C","__proto__":"P"}',
						},
					],
				};
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [restored, plain] }));
				await context.refresh();
				expect(context.variableValue("k", "SENTINEL")).toBe("NEW");
				expect(context.variableValue("valueOf", "SENTINEL")).toBe("V");
				expect(context.variableValue("toString", "SENTINEL")).toBe("T");
				expect(context.variableValue("constructor", "SENTINEL")).toBe("C");
				expect(context.variableValue("__proto__", "SENTINEL")).toBe("P");
				expect(Object.getPrototypeOf(context._assignments.plain.variables)).toBe(Object.prototype);
			});

			it("does not restore a removed arm's variables once the experiment id changes", async () => {
				const variants = [
					{ name: "A", config: '{"k":"a"}' },
					{ name: "B", config: '{"k":"b"}' },
					{ name: "C", config: '{"k":"c"}' },
				];
				const before = { ...shared(1, [0, 0, 1], {}), variants };
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [before] });
				context.override("shared_1", 2);
				expect(context.variableValue("k", "SENTINEL")).toBe("c");
				provider.getContextData.mockReturnValue(
					Promise.resolve({ experiments: [{ ...before, variants: variants.slice(0, 2), split: [0, 1] }] })
				);
				await context.refresh();
				expect(context.variableValue("k", "SENTINEL")).toBe("SENTINEL");
				// A different experiment now uses the name: the cached assignment must not adopt its arm.
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [{ ...before, id: 99 }] }));
				await context.refresh();
				expect(context.peekVariableValue("k", "SENTINEL")).toBe("SENTINEL");
			});

			it("returns the default when a refresh removes a cached override's arm", async () => {
				const before = {
					...shared(1, [1, 0], {}),
					variants: [
						{ name: "A", config: '{"k":"a"}' },
						{ name: "B", config: '{"k":"b"}' },
						{ name: "C", config: '{"k":"c"}' },
					],
					split: [0.34, 0.33, 0.33],
				};
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [before] });
				context.override("shared_1", 2);
				expect(context.variableValue("k", "SENTINEL")).toBe("c");
				const after = { ...before, variants: before.variants.slice(0, 2), split: [0.5, 0.5] };
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [after] }));
				await context.refresh();
				expect(context.peekVariableValue("k", "SENTINEL")).toBe("SENTINEL");
				expect(context.variableValue("k", "SENTINEL")).toBe("SENTINEL");
			});

			it("keeps a retained unit's value and prototype keys across remove and restore refreshes", async () => {
				const before = {
					...shared(1, [0, 1], {}),
					variants: [
						{ name: "A", config: '{"k":"a1"}' },
						{ name: "B", config: '{"k":"OLD"}' },
					],
				};
				const plain = { ...shared(2, [0, 1], { other: 1 }), name: "plain" };
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [before, plain] });
				expect(context.variableValue("k", "SENTINEL")).toBe("OLD");
				expect(context.treatment("plain")).toBe(1);
				const removed = { ...before, variants: [before.variants[0]] };
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [removed, plain] }));
				await context.refresh();
				expect(context.variableValue("k", "SENTINEL")).toBe("SENTINEL");
				const restored = {
					...before,
					variants: [
						{ name: "A", config: '{"k":"a1"}' },
						{
							name: "B",
							config: '{"k":"NEW","valueOf":"V","toString":"T","constructor":"C","__proto__":"P"}',
						},
					],
				};
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [restored, plain] }));
				await context.refresh();
				expect(context.variableValue("k", "SENTINEL")).toBe("NEW");
				expect(context.variableValue("valueOf", "SENTINEL")).toBe("V");
				expect(context.variableValue("toString", "SENTINEL")).toBe("T");
				expect(context.variableValue("constructor", "SENTINEL")).toBe("C");
				expect(context.variableValue("__proto__", "SENTINEL")).toBe("P");
				expect(Object.getPrototypeOf(context._assignments.plain.variables)).toBe(Object.prototype);
			});

			it("refreshes after an overridden experiment named like an Object.prototype member stops", async () => {
				const named = { ...shared(1, [0, 1], {}), name: "toString" };
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [named] });
				context.override("toString", 1);
				expect(context.treatment("toString")).toBe(1);
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [] }));
				await expect(context.refresh()).resolves.toBeUndefined();
				expect(context.experiments()).toEqual([]);
			});

			it("keeps Object.prototype on ordinary configs", () => {
				const context = new Context(sdk, contextOptions, contextParams, {
					experiments: [shared(1, [0, 1], {}), { ...protoKeyed(config), id: 2, name: "shared_2" }],
				});
				expect(Object.getPrototypeOf(context._index.shared_1.variables[1])).toBe(Object.prototype);
				expect(Object.getPrototypeOf(context._index.shared_2.variables[1])).toBe(null);
			});

			it("does not resolve inherited members after a refresh makes an experiment prototype-keyed", async () => {
				const before = {
					...shared(1, [1, 0], {}),
					variants: [
						{ name: "A", config: '{"other":1}' },
						{ name: "B", config: null },
					],
				};
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [before] });
				expect(context.treatment("shared_1")).toBe(0);
				const after = {
					...before,
					variants: [before.variants[0], { name: "B", config: '{"toString":"T","valueOf":"V"}' }],
				};
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [after] }));
				await context.refresh();
				for (const key of ["toString", "valueOf"]) {
					expect(context.peekVariableValue(key, "SENTINEL")).toBe("SENTINEL");
					expect(context.variableValue(key, "SENTINEL")).toBe("SENTINEL");
				}
			});

			it("lists each key as an own entry of variableKeys()", () => {
				const context = new Context(sdk, contextOptions, contextParams, {
					experiments: [protoKeyed(config), { ...protoKeyed({ toString: "x" }), id: 2, name: "shared_2" }],
				});
				const variableKeys = context.variableKeys();
				expect(Object.getPrototypeOf(variableKeys)).toBe(Object.prototype);
				expect(Object.keys(variableKeys).sort()).toEqual([...keys].sort());
				expect(variableKeys.toString).toEqual(["shared_1", "shared_2"]);
				expect(Object.getOwnPropertyDescriptor(variableKeys, "__proto__").value).toEqual(["shared_1"]);
			});
		});

		describe("experiment names and unit types named like Object.prototype members", () => {
			const memberNames = ["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__"];
			const named = (experimentName, over = {}) => ({ ...shared(1, [0, 1], {}), name: experimentName, ...over });
			const exposures = (context) => context._exposures.map((x) => [x.name, x.variant, x.custom, x.overridden]);

			it.each(memberNames)("assigns and caches an experiment named %s like any other", async (member) => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [named(member)] });
				expect(context.peek(member)).toBe(1);
				expect(context.treatment(member)).toBe(1);
				expect(context.treatment(member)).toBe(1);
				expect(exposures(context)).toEqual([[member, 1, false, false]]);
				expect(Object.getPrototypeOf(context._assignments)).toBe(null);
				provider.getContextData.mockReturnValue(Promise.resolve({ experiments: [named(member)] }));
				await context.refresh();
				expect(context.treatment(member)).toBe(1);
				expect(context.pending()).toBe(1);
			});

			it.each(memberNames)("applies and caches an override for an experiment named %s", (member) => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [named(member)] });
				context.override(member, 0);
				expect(context.treatment(member)).toBe(0);
				expect(context.treatment(member)).toBe(0);
				expect(exposures(context)).toEqual([[member, 0, false, true]]);
			});

			it.each(memberNames)("applies and caches a custom assignment for an experiment named %s", (member) => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [named(member)] });
				context.customAssignment(member, 0);
				expect(context.treatment(member)).toBe(0);
				expect(context.treatment(member)).toBe(0);
				expect(exposures(context)).toEqual([[member, 0, true, false]]);
			});

			it.each(memberNames)("does not apply an inherited %s as an override or custom assignment", (member) => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [named(member)] });
				expect(context.treatment(member)).toBe(1);
				expect(exposures(context)).toEqual([[member, 1, false, false]]);
			});

			it.each(memberNames)("serves the base variant for an unknown experiment named %s", (member) => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [] });
				expect(context.peek(member)).toBe(0);
				expect(context.treatment(member)).toBe(0);
				expect(context.treatment(member)).toBe(0);
				expect(exposures(context)).toEqual([[member, 0, false, false]]);
			});

			it.each(memberNames)("keeps a unit type named %s as an own unit and assigns from it", (unitType) => {
				const context = new Context(
					sdk,
					contextOptions,
					{ units: {} },
					{ experiments: [named("e", { unitType })] }
				);
				expect(context.getUnit(unitType)).toBeUndefined();
				context.unit(unitType, "u1");
				expect(context.getUnit(unitType)).toBe("u1");
				expect(Object.prototype.hasOwnProperty.call(context.getUnits(), unitType)).toBe(true);
				expect(Object.getPrototypeOf(context.getUnits())).toBe(Object.prototype);
				expect(Object.getPrototypeOf(context._assigners)).toBe(null);
				expect(() => context.unit(unitType, "u1")).not.toThrow();
				expect(() => context.unit(unitType, "u2")).toThrow(`Unit '${unitType}' UID already set.`);
				const ordinary = new Context(
					sdk,
					contextOptions,
					{ units: { other: "u1" } },
					{
						experiments: [named("e", { unitType: "other" })],
					}
				);
				expect(context.treatment("e")).toBe(ordinary.treatment("e"));
				expect(context.treatment("e")).toBe(ordinary.treatment("e"));
				expect(context._exposures.map((x) => [x.name, x.unit])).toEqual([["e", unitType]]);
			});

			it.each(memberNames)("publishes a unit type named %s", async (unitType) => {
				publisher.publish.mockReturnValue(Promise.resolve());
				const context = new Context(
					sdk,
					contextOptions,
					{ units: {} },
					{ experiments: [named("e", { unitType })] }
				);
				context.unit(unitType, "u1");
				context.treatment("e");
				await context.publish();
				const published = publisher.publish.mock.calls[publisher.publish.mock.calls.length - 1][0].units;
				expect(published).toEqual([{ type: unitType, uid: hashUnit("u1") }]);
			});

			it.each(memberNames)("holds out an experiment named %s like an ordinary one", (member) => {
				// Split [1, 0] always holds the unit out, so the experiment serves control.
				const holdout = { ...shared(9, [1, 0], {}), name: "h", holdoutType: "full" };
				const served = (experimentName) => {
					const context = new Context(sdk, contextOptions, contextParams, {
						experiments: [named(experimentName, { holdoutIds: [9] })],
						holdouts: [holdout],
					});
					const variants = [context.treatment(experimentName), context.treatment(experimentName)];
					return [
						variants,
						context._exposures.map((x) => (x.name === experimentName ? "experiment" : x.name)),
					];
				};
				expect(served(member)).toEqual(served("ordinary"));
			});

			it.each(memberNames)("treats an unset unit type named %s as missing", (unitType) => {
				const context = new Context(
					sdk,
					contextOptions,
					{ units: {} },
					{ experiments: [named("e", { unitType })] }
				);
				expect(context.peek("e")).toBe(0);
				expect(context.treatment("e")).toBe(0);
				expect(context._exposures.map((x) => [x.name, x.assigned, x.unit])).toEqual([["e", false, unitType]]);
			});

			it.each(memberNames)("keeps a cached assignment whose unset unit type is named %s", (unitType) => {
				// Split [1, 0] always holds out; with no unit the holdout entry is null, which marks the
				// assignment for re-resolution once that unit is set (and only then).
				const holdout = { ...shared(9, [1, 0], {}), name: "h", holdoutType: "full", unitType };
				const context = new Context(
					sdk,
					contextOptions,
					{ units: {} },
					{
						experiments: [named("e", { unitType, holdoutIds: [9] })],
						holdouts: [holdout],
					}
				);
				context.peek("e");
				const cached = context._assignments.e;
				expect(cached.holdoutAssignments).toEqual([null]);
				context.peek("e");
				expect(context._assignments.e).toBe(cached);
				context.unit(unitType, "u1");
				context.peek("e");
				expect(context._assignments.e).not.toBe(cached);
			});

			it("keeps getUnits() an ordinary object, as in 1.13.4", () => {
				const context = new Context(sdk, contextOptions, contextParams, { experiments: [] });
				const unitMap = context.getUnits();
				expect(Object.getPrototypeOf(unitMap)).toBe(Object.prototype);
				// eslint-disable-next-line no-prototype-builtins
				expect(unitMap.hasOwnProperty("session_id")).toBe(true);
				expect(String(unitMap)).toBe("[object Object]");
			});
		});

		it.each(["toString", "valueOf", "hasOwnProperty", "__proto__", "constructor"])(
			"returns the caller default for the unindexed prototype-named key %s",
			(key) => {
				const context = new Context(sdk, contextOptions, contextParams, {
					experiments: [shared(1, [0, 1], {})],
				});
				expect(context.peekVariableValue(key, "SENTINEL")).toBe("SENTINEL");
				expect(context.variableValue(key, "SENTINEL")).toBe("SENTINEL");
				expect(context.pending()).toBe(0);
			}
		);

		const exposures = (eventLogger) => eventLogger.mock.calls.filter((c) => c[1] === "exposure").map((c) => c[2]);
		const notInFirst = {
			audienceMismatch: { audienceStrict: true, audience: '{"filter":[{"value":false}]}' },
			missingUnit: { unitType: "device_id" },
		};

		it.each(Object.keys(notInFirst))(
			"exposes only the later winner when the lower-id candidate is not entered (%s)",
			(reason) => {
				const eventLogger = jest.fn();
				const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
					experiments: [shared(1, [1, 0], {}, notInFirst[reason]), shared(2, [1, 0], { shared: "SECOND" })],
				});
				expect(context.peekVariableValue("shared", "SENTINEL")).toBe("SECOND");
				expect(context.pending()).toBe(0);
				expect(context.variableValue("shared", "SENTINEL")).toBe("SECOND");
				expect(context.variableValue("shared", "SENTINEL")).toBe("SECOND");
				expect(context.pending()).toBe(1);
				expect(exposures(eventLogger)).toEqual([expect.objectContaining({ name: "shared_2", variant: 0 })]);
			}
		);

		it("exposes only the winner whose variant lacks the key, not the later candidate", () => {
			const eventLogger = jest.fn();
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
				experiments: [shared(1, [1, 0], {}), shared(2, [1, 0], { shared: "SECOND" })],
			});
			expect(context.variableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(exposures(eventLogger)).toEqual([expect.objectContaining({ name: "shared_1", variant: 0 })]);
		});

		it("returns the default and exposes nothing when no candidate is entered", () => {
			const eventLogger = jest.fn();
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
				experiments: [
					shared(1, [1, 0], {}, notInFirst.audienceMismatch),
					shared(2, [1, 0], { shared: "SECOND" }, notInFirst.missingUnit),
				],
			});
			expect(context.peekVariableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(context.variableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(context.variableValue("unknown", "SENTINEL")).toBe("SENTINEL");
			expect(context.pending()).toBe(0);
			expect(exposures(eventLogger)).toEqual([]);
		});

		it.each(["override", "rule"])("a lower-id %s winner beats a later assigned candidate", (mode) => {
			const eventLogger = jest.fn();
			const assignmentRules = JSON.stringify({
				rules: [{ name: "treat", type: "assign", conditions: { value: true }, environments: [], variant: 1 }],
			});
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
				experiments: [
					shared(
						1,
						[1, 0],
						{},
						{ ...notInFirst.audienceMismatch, ...(mode === "rule" ? { assignmentRules } : {}) }
					),
					shared(2, [1, 0], { shared: "SECOND" }),
				],
			});
			if (mode === "override") context.override("shared_1", 1);
			expect(context.peekVariableValue("shared", "SENTINEL")).toBe("value_1");
			expect(context.pending()).toBe(0);
			expect(context.variableValue("shared", "SENTINEL")).toBe("value_1");
			expect(exposures(eventLogger)).toEqual([
				expect.objectContaining({
					name: "shared_1",
					variant: 1,
					overridden: mode === "override",
					ruleOverride: mode === "rule",
				}),
			]);
		});

		it("fires the winner's applicable holdouts before its own exposure, like Java", () => {
			const eventLogger = jest.fn();
			const holdout = {
				...shared(11, [0, 1], {}),
				name: "holdout_11",
				variants: [
					{ name: "A", config: null },
					{ name: "B", config: null },
				],
			};
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
				experiments: [shared(1, [1, 0], { shared: "FIRST" }, { holdoutIds: [11] })],
				holdouts: [holdout],
			});
			expect(context.variableValue("shared", "SENTINEL")).toBe("FIRST");
			expect(exposures(eventLogger).map((e) => e.name)).toEqual(["holdout_11", "shared_1"]);
		});

		it.each(["override", "custom", "fullOn"])("exposes an out-of-range %s winner like Java", (mode) => {
			const eventLogger = jest.fn();
			// Control defines the key, so serving variant 0 instead of the default would be caught.
			const first = shared(1, [1, 0], { shared: "CONTROL" }, mode === "fullOn" ? { fullOnVariant: 7 } : {});
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, {
				experiments: [first, shared(2, [1, 0], { shared: "SECOND" })],
			});
			if (mode === "override") context.override("shared_1", 7);
			if (mode === "custom") context.customAssignment("shared_1", 7);
			expect(context.peekVariableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(context.pending()).toBe(0);
			expect(context.variableValue("shared", "SENTINEL")).toBe("SENTINEL");
			expect(exposures(eventLogger)).toEqual([expect.objectContaining({ name: "shared_1", variant: 7 })]);
		});
	});

	describe("variableValue()", () => {
		it("should not return variable values when unassigned", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.pending()).toEqual(0);

			expect(context.variableValue("banner.size", 17)).toEqual(17);

			done();
		});
		it("should return variable values when overridden", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.pending()).toEqual(0);

			context.override("exp_test_ab", 0);

			expect(context.variableValue("banner.size", 17)).toEqual("tiny");

			done();
		});
		it("conflicting key disjoint audiences", (done) => {
			const context1 = new Context(sdk, contextOptions, contextParams, disjointedContextResponse);
			const context2 = new Context(sdk, contextOptions, contextParams, disjointedContextResponse);

			expect(context1.pending()).toEqual(0);
			expect(context2.pending()).toEqual(0);

			expect(expectedVariants["exp_test_ab"]).not.toEqual(0);
			expect(expectedVariants["exp_test_abc"]).not.toEqual(0);

			context1.attribute("age", 20);
			expect(context1.variableValue("icon", "square")).toEqual("arrow");

			context2.attribute("age", 19);
			expect(context2.variableValue("icon", "square")).toEqual("circle");

			done();
		});
		it("should queue exposures", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			const experiments = context.experiments();

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				const actual = context.variableValue(key, 17);
				const eligible = experimentName !== "exp_test_not_eligible";

				if (eligible && experiments.indexOf(experimentName) !== -1) {
					expect(actual).toEqual(expectedVariables[key]);
				} else {
					expect(actual).toBe(17);
				}
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 2,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_abc",
								overridden: false,
								unit: "session_id",
								variant: 2,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 3,
								assigned: true,
								eligible: false,
								exposedAt: 1611141535729,
								name: "exp_test_not_eligible",
								overridden: false,
								unit: "user_id",
								variant: 0,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 4,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_fullon",
								overridden: false,
								unit: "session_id",
								variant: 2,
								fullOn: true,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 5,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_custom_fields",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should queue exposures after peekVariable()", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			const experiments = context.experiments();

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				const actual = context.peekVariableValue(key, 17);
				const eligible = experimentName !== "exp_test_not_eligible";

				if (eligible && experiments.indexOf(experimentName) !== -1) {
					expect(actual).toEqual(expectedVariables[key]);
				} else {
					expect(actual).toBe(17);
				}
			}

			expect(context.pending()).toEqual(0);

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				const actual = context.variableValue(key, 17);
				const eligible = experimentName !== "exp_test_not_eligible";

				if (eligible && experiments.indexOf(experimentName) !== -1) {
					expect(actual).toEqual(expectedVariables[key]);
				} else {
					expect(actual).toBe(17);
				}
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			done();
		});

		it("should queue exposures only once", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			const experiments = context.experiments();

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				const actual = context.variableValue(key, 17);
				const eligible = experimentName !== "exp_test_not_eligible";

				if (eligible && experiments.indexOf(experimentName) !== -1) {
					expect(actual).toEqual(expectedVariables[key]);
				} else {
					expect(actual).toBe(17);
				}
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				const actual = context.variableValue(key, 17);
				const eligible = experimentName !== "exp_test_not_eligible";

				if (eligible && experiments.indexOf(experimentName) !== -1) {
					expect(actual).toEqual(expectedVariables[key]);
				} else {
					expect(actual).toBe(17);
				}
			}

			expect(context.pending()).toEqual(getContextResponse.experiments.length);

			done();
		});

		it("should call event logger", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			const experiments = context.experiments();
			const exposed = {};

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				SDK.defaultEventLogger.mockClear();
				context.variableValue(key, 17);

				if (experiments.indexOf(experimentName) !== -1) {
					const experiment = getContextResponse.experiments.filter((x) => x.name === experimentName)[0];
					if (!(experimentName in exposed)) {
						exposed[experimentName] = true;
						expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
						expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "exposure", {
							exposedAt: timeOrigin,
							eligible: experiment.name !== "exp_test_not_eligible",
							assigned: true,
							overridden: false,
							id: experiment.id,
							name: experiment.name,
							unit: experiment.unitType,
							variant: expectedVariants[experiment.name],
							fullOn: experiment.name === "exp_test_fullon",
							custom: false,
							audienceMismatch: false,
							ruleOverride: false,
						});
					} else {
						expect(SDK.defaultEventLogger).not.toHaveBeenCalled();
					}
				}
			}

			// check it calls logger only once
			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				SDK.defaultEventLogger.mockClear();
				context.variableValue(key, 17);
				if (experiments.indexOf(experimentName) !== -1) {
					expect(SDK.defaultEventLogger).not.toHaveBeenCalled();
				}
			}

			done();
		});

		it("should return defaultValue on unknown variable", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.variableValue("not.found", 17)).toBe(17);

			done();
		});

		it("should queue exposure with audienceMatch true on audience match", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);
			context.attribute("age", 21);

			expect(context.variableValue("banner.size", "small")).toEqual("large");

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						attributes: [
							{
								name: "age",
								setAt: 1611141535729,
								value: 21,
							},
						],
						exposures: [
							{
								id: 1,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should queue exposure with audienceMatch false on audience mismatch", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);

			expect(context.variableValue("banner.size", "small")).toEqual("large");

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_ab",
								overridden: false,
								unit: "session_id",
								variant: 1,
								fullOn: false,
								custom: false,
								audienceMismatch: true,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		// The unit is not in a strict-mismatched experiment, so a variable read must not expose it;
		// treatment() still records the audience mismatch (see the treatment() tests).
		it("should not queue an exposure on audience mismatch in strict mode", () => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.variableValue("banner.size", "small")).toEqual("small");

			expect(context.pending()).toEqual(0);
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.variableValue("button.color", 17);

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.variableValue("button.color", 17)).toThrow("ABsmartly Context is finalized.");

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.variableValue("button.color", 17)).toThrow("ABsmartly Context is finalizing.");
		});
	});

	describe("peekVariableValue()", () => {
		it("should not return variable values when unassigned", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.pending()).toEqual(0);

			expect(context.peekVariableValue("banner.size", 17)).toEqual(17);

			done();
		});
		it("should return variable values when overridden", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.pending()).toEqual(0);

			context.override("exp_test_ab", 0);

			expect(context.peekVariableValue("banner.size", 17)).toEqual("tiny");

			done();
		});
		it("conflicting key disjoint audiences", (done) => {
			const context1 = new Context(sdk, contextOptions, contextParams, disjointedContextResponse);
			const context2 = new Context(sdk, contextOptions, contextParams, disjointedContextResponse);

			expect(context1.pending()).toEqual(0);
			expect(context2.pending()).toEqual(0);

			expect(expectedVariants["exp_test_ab"]).not.toEqual(0);
			expect(expectedVariants["exp_test_abc"]).not.toEqual(0);

			context1.attribute("age", 20);
			expect(context1.peekVariableValue("icon", "square")).toEqual("arrow");

			context2.attribute("age", 19);
			expect(context2.peekVariableValue("icon", "square")).toEqual("circle");

			expect(context1.pending()).toEqual(0);
			expect(context2.pending()).toEqual(0);

			done();
		});

		it("should pick lowest experiment id on conflicting key", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, lowestIdConflictingKeyContextResponse);

			expect(context.pending()).toEqual(0);

			expect(expectedVariants["exp_test_ab"]).not.toEqual(0);
			expect(expectedVariants["exp_test_abc"]).not.toEqual(0);

			expect(context.peekVariableValue("icon", "square")).toEqual("circle");

			done();
		});

		it("should not queue exposures", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			const experiments = context.experiments();

			for (const [key, experimentNames] of Object.entries(variableExperiments)) {
				const experimentName = experimentNames[0];
				const actual = context.peekVariableValue(key, 17);
				const eligible = experimentName !== "exp_test_not_eligible";

				if (eligible && experiments.indexOf(experimentName) !== -1) {
					expect(actual).toEqual(expectedVariables[key]);
				} else {
					expect(actual).toBe(17);
				}
			}

			expect(context.pending()).toEqual(0);

			done();
		});

		it("should return defaultValue on unknown override variant", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			for (const experiment of getContextResponse.experiments) {
				context.override(experiment.name, expectedVariants[experiment.name] + 11);
			}
			context.override("not_found", 3);

			for (const key of Object.keys(variableExperiments)) {
				const actual = context.peekVariableValue(key, 17);
				expect(actual).toBe(17);
			}

			expect(context.pending()).toEqual(0);

			done();
		});

		it("should return assigned variant on audience mismatch in non-strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceContextResponse);

			expect(context.peekVariableValue("banner.size", "small")).toEqual("large");

			done();
		});

		it("should return control variant on audience mismatch in strict mode", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, audienceStrictContextResponse);

			expect(context.peekVariableValue("banner.size", "small")).toEqual("small");

			done();
		});
	});

	describe("variableKeys()", () => {
		it("should return all active keys", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, refreshContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.variableKeys()).toMatchObject(variableExperiments);

			expect(context.pending()).toEqual(0);

			done();
		});
	});

	describe("track()", () => {
		it("should queue goals", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			context.track("goal1", { amount: 125, hours: 245 });
			context.track("goal2", { tries: 7 });

			expect(context.pending()).toEqual(2);

			context.track("goal2", { tests: 12 });

			expect(context.pending()).toEqual(3);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						goals: [
							{
								achievedAt: 1611141535729,
								name: "goal1",
								properties: { amount: 125, hours: 245 },
							},
							{
								achievedAt: 1611141535729,
								name: "goal2",
								properties: { tries: 7 },
							},
							{
								achievedAt: 1611141535729,
								name: "goal2",
								properties: { tests: 12 },
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should call event logger", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			SDK.defaultEventLogger.mockClear();
			context.track("goal1", { amount: 125, hours: 245 });
			expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
			expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "goal", {
				achievedAt: timeOrigin,
				name: "goal1",
				properties: { amount: 125, hours: 245 },
			});

			done();
		});

		it("should not throw when goal property values are numbers or objects with number values", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(() => context.track("goal1", { test: { flt: 1.5, int: 2 } })).not.toThrowError();
			expect(() => context.track("goal1", { test: {} })).not.toThrowError();
			expect(() => context.track("goal1", { test: null })).not.toThrowError();

			expect(context.pending()).toEqual(3);

			done();
		});

		it("should not throw when goal properties is null or undefined", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(() => context.track("goal1")).not.toThrowError();
			expect(() => context.track("goal1", null)).not.toThrowError();
			expect(() => context.track("goal1", undefined)).not.toThrowError();

			expect(context.pending()).toEqual(3);

			done();
		});

		it("should throw when goal properties not object", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(() => context.track("goal1", 125.0)).toThrowError("Goal 'goal1' properties must be of type object.");
			expect(() => context.track("goal1", true)).toThrowError("Goal 'goal1' properties must be of type object.");
			expect(() => context.track("goal1", "testy")).toThrowError(
				"Goal 'goal1' properties must be of type object."
			);
			expect(() => context.track("goal1", [])).toThrowError("Goal 'goal1' properties must be of type object.");

			done();
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.track("payment", { amount: 125 })).toThrow();

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.track("payment", { amount: 125 })).toThrow();
		});

		it("should queue when not ready", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.pending()).toEqual(0);
			expect(context.isReady()).toEqual(false);

			context.track("goal1", { amount: 125 });

			expect(context.pending()).toEqual(1);
			expect(context.isReady()).toEqual(false);

			context.ready().then(() => {
				expect(context.pending()).toEqual(1);

				done();
			});
		});

		it("should start timeout after ready if queue is not empty", (done) => {
			jest.useFakeTimers("legacy");
			jest.spyOn(global, "setTimeout");

			const publishDelay = 100;
			const context = new Context(
				sdk,
				Object.assign(contextOptions, { publishDelay }),
				contextParams,
				Promise.resolve(getContextResponse)
			);

			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin);

			context.track("goal1", { amount: 125 });

			expect(context.pending()).toEqual(1);

			context.ready().then(() => {
				expect(setTimeout).toHaveBeenCalledTimes(1);
				expect(setTimeout).toHaveBeenLastCalledWith(expect.anything(), publishDelay);

				jest.advanceTimersByTime(publishDelay - 1);

				expect(publisher.publish).not.toHaveBeenCalled();

				publisher.publish.mockReturnValue(Promise.resolve({}));

				jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

				jest.advanceTimersByTime(2);

				expect(publisher.publish).toHaveBeenCalledTimes(1);
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535829,
						units: publishUnits,
						hashed: true,

						goals: [
							{
								name: "goal1",
								achievedAt: 1611141535729,
								properties: { amount: 125 },
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});
	});

	describe("publish()", () => {
		it("should not call client publish when queue is empty", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).not.toHaveBeenCalled();
				done();
			});
		});

		it("should propagate client error message", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			context.track("goal1", { amount: 125 });

			publisher.publish.mockReturnValue(Promise.reject("test"));

			context.publish().catch((e) => {
				expect(e).toEqual("test");

				done();
			});
		});

		it.each([undefined, null, false])(
			"should reject and restore the batch when the publisher rejects with the falsy reason %p",
			(falsyReason, done) => {
				const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

				context.track("goal1", { amount: 125 });
				expect(context.pending()).toEqual(1);

				publisher.publish.mockReturnValue(Promise.reject(falsyReason));

				context.publish().then(
					() => done(new Error("publish() must not resolve when the publisher rejected")),
					(e) => {
						expect(e).toBeTruthy();
						expect(context.pending()).toEqual(1);

						done();
					}
				);
			}
		);

		it("should call client publish", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");
			context.treatment("exp_test_not_eligible");

			Date.now.mockImplementation(() => timeOrigin + 1); // ensure that time is kept separately per event
			context.track("goal1", { amount: 125, hours: 245 });

			Date.now.mockImplementation(() => timeOrigin + 2);
			context.attribute("attr1", "value1");

			Date.now.mockImplementation(() => timeOrigin + 3);
			context.attributes({
				attr2: "value2",
				attr3: 3,
				attr4: 5.0,
				attr5: true,
				attr6: [1, 2, 3, 4],
				attr7: null,
				attr8: [],
				attr9: [null, 1, 2],
				attr10: ["one", null, "two"],
				attr11: [null, null],
			});

			expect(context.pending()).toEqual(3);

			publisher.publish.mockReturnValue(Promise.resolve());

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledTimes(1);
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535829,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								name: "exp_test_ab",
								unit: "session_id",
								exposedAt: 1611141535729,
								variant: 1,
								assigned: true,
								eligible: true,
								overridden: false,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 3,
								name: "exp_test_not_eligible",
								unit: "user_id",
								exposedAt: 1611141535729,
								variant: 0,
								assigned: true,
								eligible: false,
								overridden: false,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
						goals: [
							{
								name: "goal1",
								achievedAt: 1611141535730,
								properties: { amount: 125, hours: 245 },
							},
						],
						attributes: [
							{
								name: "attr1",
								setAt: 1611141535731,
								value: "value1",
							},
							{
								name: "attr2",
								setAt: 1611141535732,
								value: "value2",
							},
							{
								name: "attr3",
								setAt: 1611141535732,
								value: 3,
							},
							{
								name: "attr4",
								setAt: 1611141535732,
								value: 5.0,
							},
							{
								name: "attr5",
								setAt: 1611141535732,
								value: true,
							},
							{
								name: "attr6",
								setAt: 1611141535732,
								value: [1, 2, 3, 4],
							},
							{
								name: "attr7",
								setAt: 1611141535732,
								value: null,
							},
							{
								name: "attr8",
								setAt: 1611141535732,
								value: [],
							},
							{
								name: "attr9",
								setAt: 1611141535732,
								value: [null, 1, 2],
							},
							{
								name: "attr10",
								setAt: 1611141535732,
								value: ["one", null, "two"],
							},

							{
								name: "attr11",
								setAt: 1611141535732,
								value: [null, null],
							},
						],
					},
					sdk,
					context,
					undefined
				);

				expect(context.pending()).toEqual(0);

				done();
			});
		});

		it("should pass through request options", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.track("goal1", { amount: 125, hours: 245 });

			publisher.publish.mockReturnValue(Promise.resolve());

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context.publish({ timeout: 1234 }).then(() => {
				expect(publisher.publish).toHaveBeenCalledTimes(1);
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535829,
						units: publishUnits,
						hashed: true,

						goals: [
							{
								name: "goal1",
								achievedAt: 1611141535729,
								properties: { amount: 125, hours: 245 },
							},
						],
					},
					sdk,
					context,
					{
						timeout: 1234,
					}
				);

				expect(context.pending()).toEqual(0);

				done();
			});
		});

		it("should call event logger on error", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.track("goal1", { amount: 125, hours: 245 });

			publisher.publish.mockReturnValue(Promise.reject("test error"));

			SDK.defaultEventLogger.mockClear();
			context.publish().catch((error) => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "error", error);

				done();
			});
		});

		it("should call event logger on success", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.track("goal1", { amount: 125, hours: 245 });

			publisher.publish.mockReturnValue(Promise.resolve());

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			SDK.defaultEventLogger.mockClear();
			context.publish().then(() => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "publish", {
					publishedAt: 1611141535829,
					units: publishUnits,
					hashed: true,

					goals: [
						{
							achievedAt: 1611141535729,
							name: "goal1",
							properties: { amount: 125, hours: 245 },
						},
					],
				});

				done();
			});
		});

		it("should not call client publish when failed", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.reject("bad request error text"));
			context.ready().then(() => {
				context.treatment("exp_test_ab");

				Date.now.mockImplementation(() => timeOrigin + 1); // ensure that time is kept separately per event
				context.track("goal1", { amount: 125, hours: 245 });

				expect(context.pending()).toEqual(2);

				context.publish().then(() => {
					expect(publisher.publish).not.toHaveBeenCalled();
					expect(context.pending()).toEqual(0);

					done();
				});
			});
		});

		it("should reset internal queues and keep attributes overrides and custom assignments", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");
			context.track("goal1", { amount: 125, hours: 245 });
			context.attribute("attr1", "value1");

			context.override("not_found", 3);
			expect(context.treatment("not_found")).toEqual(3);

			context.customAssignment("exp_test_abc", 3);
			expect(context.treatment("exp_test_abc")).toEqual(3);

			expect(context.pending()).toEqual(4);

			publisher.publish.mockReturnValue(Promise.resolve({}));

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context
				.publish()
				.then(() => {
					expect(publisher.publish).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledWith(
						{
							publishedAt: 1611141535829,
							units: publishUnits,
							hashed: true,

							exposures: [
								{
									id: 1,
									name: "exp_test_ab",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 1,
									assigned: true,
									eligible: true,
									overridden: false,
									fullOn: false,
									custom: false,
									audienceMismatch: false,
									ruleOverride: false,
								},
								{
									id: 0,
									name: "not_found",
									unit: null,
									exposedAt: 1611141535729,
									variant: 3,
									assigned: false,
									eligible: true,
									overridden: true,
									fullOn: false,
									custom: false,
									audienceMismatch: false,
									ruleOverride: false,
								},
								{
									id: 2,
									name: "exp_test_abc",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 3,
									assigned: true,
									eligible: true,
									overridden: false,
									fullOn: false,
									custom: true,
									audienceMismatch: false,
									ruleOverride: false,
								},
							],
							goals: [
								{
									name: "goal1",
									achievedAt: 1611141535729,
									properties: { amount: 125, hours: 245 },
								},
							],
							attributes: [
								{
									name: "attr1",
									setAt: 1611141535729,
									value: "value1",
								},
							],
						},
						sdk,
						context,
						undefined
					);

					expect(context.pending()).toEqual(0);

					publisher.publish.mockClear();
				})
				.then(() => {
					context.track("goal2", { test: 999 });

					return context.publish();
				})
				.then(() => {
					expect(publisher.publish).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledWith(
						{
							publishedAt: 1611141535829,
							units: publishUnits,
							hashed: true,

							goals: [
								{
									name: "goal2",
									achievedAt: 1611141535829,
									properties: { test: 999 },
								},
							],
							attributes: [
								{
									name: "attr1",
									setAt: 1611141535729,
									value: "value1",
								},
							],
						},
						sdk,
						context,
						undefined
					);

					expect(context.pending()).toEqual(0);

					expect(context.treatment("exp_test_abc")).toEqual(3);
					expect(context.treatment("not_found")).toEqual(3);

					expect(context.pending()).toEqual(0);

					done();
				});
		});

		it("should be called options.publishDelay ms after an exposure being queued", () => {
			jest.useFakeTimers("legacy");
			jest.spyOn(global, "setTimeout");

			const publishDelay = 100;
			const context = new Context(
				sdk,
				Object.assign(contextOptions, { publishDelay }),
				contextParams,
				getContextResponse
			);

			expect(context.isReady()).toEqual(true);
			expect(context.isFailed()).toEqual(false);

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);
			expect(setTimeout).toHaveBeenCalledTimes(1);
			expect(setTimeout).toHaveBeenLastCalledWith(expect.anything(), publishDelay);

			context.track("goal1", { amount: 125 });

			expect(context.pending()).toEqual(2);
			expect(setTimeout).toHaveBeenCalledTimes(1); // no new calls
			expect(setTimeout).toHaveBeenLastCalledWith(expect.anything(), publishDelay);

			jest.advanceTimersByTime(publishDelay - 1);

			expect(publisher.publish).not.toHaveBeenCalled();

			publisher.publish.mockReturnValue(Promise.resolve({}));

			jest.advanceTimersByTime(2);

			expect(publisher.publish).toHaveBeenCalledTimes(1);
		});

		it("should be called options.publishDelay ms after a goal being queued", () => {
			jest.useFakeTimers("legacy");
			jest.spyOn(global, "setTimeout");

			const publishDelay = 100;
			const context = new Context(
				sdk,
				Object.assign(contextOptions, { publishDelay }),
				contextParams,
				getContextResponse
			);

			expect(context.isReady()).toEqual(true);
			expect(context.isFailed()).toEqual(false);

			context.track("goal1", { amount: 125 });

			expect(context.pending()).toEqual(1);
			expect(setTimeout).toHaveBeenCalledTimes(1);
			expect(setTimeout).toHaveBeenLastCalledWith(expect.anything(), publishDelay);

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(2);
			expect(setTimeout).toHaveBeenCalledTimes(1); // no new calls
			expect(setTimeout).toHaveBeenLastCalledWith(expect.anything(), publishDelay);

			jest.advanceTimersByTime(publishDelay - 1);

			expect(publisher.publish).not.toHaveBeenCalled();

			publisher.publish.mockReturnValue(Promise.resolve({}));

			jest.advanceTimersByTime(2);

			expect(publisher.publish).toHaveBeenCalledTimes(1);
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.publish()).toThrow();

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.publish()).toThrow();
		});

		it("should not restore or resend an already-delivered batch when a custom eventLogger throws on the publish success event", (done) => {
			const observerError = new Error("eventLogger failure");
			const throwingEventLogger = jest.fn((_, eventName) => {
				if (eventName === "publish") {
					throw observerError;
				}
			});

			const context = new Context(
				sdk,
				{ ...contextOptions, eventLogger: throwingEventLogger },
				contextParams,
				getContextResponse
			);

			context.track("goal1", { amount: 125 });
			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			context.publish().then(() => {
				// The batch was already delivered successfully; the observer's throw
				// must not be treated as a publish failure that restores the queue
				// and resends the batch on the next flush.
				expect(context.pending()).toEqual(0);
				expect(consoleErrorSpy).toHaveBeenCalledWith(observerError);

				publisher.publish.mockClear();

				context.publish().then(() => {
					expect(publisher.publish).not.toHaveBeenCalled();

					consoleErrorSpy.mockRestore();
					done();
				});
			});
		});
	});

	describe("finalize()", () => {
		it("should not call client publish when queue is empty", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.finalize().then(() => {
				expect(publisher.publish).not.toHaveBeenCalled();
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);
				done();
			});

			expect(context.isFinalizing()).toEqual(false);
			expect(context.isFinalized()).toEqual(true);
		});

		it("should propagate client error message", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			context.treatment("exp_test_ab");

			publisher.publish.mockReturnValue(Promise.reject("test"));

			context.finalize().catch((e) => {
				expect(e).toEqual("test");
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(false);

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(context.isFinalized()).toEqual(false);
		});

		it("should call client publish", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context.finalize().then(() => {
				expect(publisher.publish).toHaveBeenCalledTimes(1);
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535829,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								name: "exp_test_ab",
								unit: "session_id",
								exposedAt: 1611141535729,
								variant: 1,
								assigned: true,
								eligible: true,
								overridden: false,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				expect(context.pending()).toEqual(0);
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(context.isFinalized()).toEqual(false);
		});

		it("should pass through request options", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context.finalize({ timeout: 1234 }).then(() => {
				expect(publisher.publish).toHaveBeenCalledTimes(1);
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535829,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								name: "exp_test_ab",
								unit: "session_id",
								exposedAt: 1611141535729,
								variant: 1,
								assigned: true,
								eligible: true,
								overridden: false,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					{ timeout: 1234 }
				);

				expect(context.pending()).toEqual(0);
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(context.isFinalized()).toEqual(false);
		});

		it("should call event logger on error", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");

			publisher.publish.mockReturnValue(Promise.reject("test error"));

			SDK.defaultEventLogger.mockClear();
			context.finalize().catch((error) => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(1);
				expect(SDK.defaultEventLogger).toHaveBeenCalledWith(context, "error", error);
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(false);

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(context.isFinalized()).toEqual(false);
		});

		it.each([undefined, null, false])(
			"should reject and leave finalize() unfinalized when the publisher rejects with the falsy reason %p",
			(falsyReason, done) => {
				const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

				context.treatment("exp_test_ab");

				publisher.publish.mockReturnValue(Promise.reject(falsyReason));

				context.finalize().then(
					() => done(new Error("finalize() must not resolve when the publisher rejected")),
					(e) => {
						expect(e).toBeTruthy();
						expect(context.isFinalizing()).toEqual(false);
						expect(context.isFinalized()).toEqual(false);

						done();
					}
				);
			}
		);

		it("should call event logger on success", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");

			publisher.publish.mockReturnValue(Promise.resolve());

			SDK.defaultEventLogger.mockClear();
			context.finalize().then(() => {
				expect(SDK.defaultEventLogger).toHaveBeenCalledTimes(2);
				expect(SDK.defaultEventLogger).toHaveBeenLastCalledWith(context, "finalize", undefined);
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(context.isFinalized()).toEqual(false);
		});

		it("should not call client publish when failed", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.reject("bad request error text"));
			context.ready().then(() => {
				context.treatment("exp_test_ab");

				expect(context.pending()).toEqual(1);

				context.finalize().then(() => {
					expect(publisher.publish).not.toHaveBeenCalled();
					expect(context.pending()).toEqual(0);
					expect(context.isFinalizing()).toEqual(false);
					expect(context.isFinalized()).toEqual(true);

					done();
				});

				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);
			});
		});

		it("should still settle finalize() when a custom eventLogger throws while discarding events after failed initialization", (done) => {
			// The constructor's own ready-rejection handler also calls the
			// eventLogger with "error" — only start throwing after that call, so
			// this isolates the discard path inside _flush()/_finalize().
			const throwingEventLogger = jest.fn((_, eventName) => {
				if (eventName === "error" && throwingEventLogger.mock.calls.length > 1) {
					throw new Error("eventLogger boom on error");
				}
			});

			const context = new Context(
				sdk,
				{ ...contextOptions, eventLogger: throwingEventLogger },
				contextParams,
				Promise.reject("bad request error text")
			);

			context.ready().then(() => {
				context.treatment("exp_test_ab");
				expect(context.pending()).toEqual(1);

				const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

				// Discarding queued events after a failed init must still settle
				// finalize() (and clear the queue) even when the eventLogger throws —
				// otherwise `_finalizing` is left referencing a promise that never
				// resolves or rejects.
				context.finalize().then(() => {
					expect(publisher.publish).not.toHaveBeenCalled();
					expect(context.pending()).toEqual(0);
					expect(context.isFinalizing()).toEqual(false);
					expect(context.isFinalized()).toEqual(true);
					expect(consoleErrorSpy).toHaveBeenCalled();

					consoleErrorSpy.mockRestore();
					done();
				});
			});
		});

		it("should return current promise when called twice", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");

			publisher.publish.mockReturnValue(Promise.resolve());

			const firstPromise = context.finalize();
			const secondPromise = context.finalize();

			expect(secondPromise).toBe(firstPromise);

			secondPromise.then(() => {
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(context.isFinalized()).toEqual(false);
		});

		it("should return completed promise when already finalized", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.treatment("exp_test_ab");

			publisher.publish.mockReturnValue(Promise.resolve());

			context.finalize().then(() => {
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				context.finalize().then(() => {
					done();
				});
			});
		});

		it("should cancel refresh timer", (done) => {
			jest.useFakeTimers("legacy");
			jest.spyOn(global, "setInterval");
			jest.spyOn(global, "clearInterval");

			const refreshPeriod = 1000;
			const context = new Context(
				sdk,
				Object.assign(contextOptions, { refreshPeriod }),
				contextParams,
				getContextResponse
			);

			expect(context.isReady()).toEqual(true);
			expect(context.isFailed()).toEqual(false);

			expect(setInterval).toHaveBeenCalledTimes(1);
			expect(setInterval).toHaveBeenCalledWith(expect.anything(), refreshPeriod);
			const timerId = setInterval.mock.results[0].value;

			context.finalize().then(() => {
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				expect(clearInterval).toHaveBeenCalledTimes(1);
				expect(clearInterval).toHaveBeenCalledWith(timerId);

				done();
			});
		});

		it("should not finalize while a concurrent publish() is still in flight", (done) => {
			jest.useRealTimers();

			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0 },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);

			let resolvePublish;
			publisher.publish.mockReturnValue(
				new Promise((resolve) => {
					resolvePublish = resolve;
				})
			);

			const publishPromise = context.publish();

			// publish() has already reset the internal queue synchronously, so a
			// naive pending()-based check would see an empty queue here even though
			// the request has not settled yet.
			expect(context.pending()).toEqual(0);

			const finalizePromise = context.finalize();

			// finalize() must not complete (or mark the context finalized) while the
			// in-flight publish it is racing against hasn't settled.
			expect(context.isFinalized()).toEqual(false);
			expect(context.isFinalizing()).toEqual(true);

			// Give any (incorrect) synchronous finalize path a chance to run before
			// resolving the in-flight publish.
			Promise.resolve()
				.then(() => Promise.resolve())
				.then(() => Promise.resolve())
				.then(() => {
					expect(context.isFinalized()).toEqual(false);
					expect(publisher.publish).toHaveBeenCalledTimes(1);

					resolvePublish();

					return Promise.all([publishPromise, finalizePromise]);
				})
				.then(() => {
					expect(context.isFinalized()).toEqual(true);
					expect(context.isFinalizing()).toEqual(false);
					expect(context.pending()).toEqual(0);
					// finalize() waited on the same in-flight publish instead of
					// triggering a second, redundant request.
					expect(publisher.publish).toHaveBeenCalledTimes(1);

					done();
				});
		});

		it("should restore the queue and reject when the publisher throws synchronously", (done) => {
			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0 },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);

			const syncError = new Error("synchronous publisher failure");
			publisher.publish.mockImplementation(() => {
				throw syncError;
			});

			context.publish().catch((e) => {
				expect(e).toBe(syncError);
				// The snapshot taken before the (synchronously throwing) publish call
				// must be restored so the events are retried on the next flush.
				expect(context.pending()).toEqual(1);

				done();
			});
		});

		it("should not brick finalize() when a custom publisher returns a non-Promise value", (done) => {
			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0 },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);

			// A beacon-style or misimplemented custom publisher that forgets to
			// return a promise (e.g. `navigator.sendBeacon`-style success flag).
			publisher.publish.mockReturnValue(true);

			context.finalize().then(() => {
				expect(context.pending()).toEqual(0);
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);

				done();
			});
		});

		it("should restore a failed batch ahead of events recorded during the in-flight publish, preserving chronological order", (done) => {
			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0 },
				contextParams,
				getContextResponse
			);

			context.track("old_goal");
			expect(context.pending()).toEqual(1);

			let rejectFirst;
			publisher.publish.mockReturnValueOnce(
				new Promise((resolve, reject) => {
					rejectFirst = reject;
				})
			);

			const firstPublish = context.publish();

			// Record a newer event while the first publish is still in flight (its
			// snapshot was already taken and _goals/_exposures were reset).
			context.track("new_goal");

			rejectFirst(new Error("transport failed"));

			firstPublish.catch((e) => {
				expect(e.message).toEqual("transport failed");
				expect(context.pending()).toEqual(2);

				publisher.publish.mockReturnValueOnce(Promise.resolve());

				context.publish().then(() => {
					const retryRequest = publisher.publish.mock.calls[1][0];
					// The restored (older) batch must come before the newer event, not
					// after it — otherwise the collector sees goals out of chronological
					// order.
					expect(retryRequest.goals.map((g) => g.name)).toEqual(["old_goal", "new_goal"]);

					done();
				});
			});
		});

		it("should clear isFinalizing() and allow a retry after a synchronously throwing publisher", (done) => {
			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0 },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);

			const syncError = new Error("synchronous publisher failure");
			publisher.publish.mockImplementationOnce(() => {
				throw syncError;
			});

			context.finalize().catch((e) => {
				expect(e).toBe(syncError);
				// A `finalize()` callback that fires synchronously (as it does here,
				// since the publisher throws before any microtask boundary) must not
				// leave isFinalizing() stuck true — otherwise the context can never
				// finalize or retry.
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(false);
				expect(context.pending()).toEqual(1);

				publisher.publish.mockReturnValue(Promise.resolve());

				context.finalize().then(() => {
					expect(context.isFinalizing()).toEqual(false);
					expect(context.isFinalized()).toEqual(true);
					expect(context.pending()).toEqual(0);
					expect(publisher.publish).toHaveBeenCalledTimes(2);

					done();
				});
			});
		});

		it("should settle the finalize() promise even when a custom eventLogger throws on the finalize event", (done) => {
			const throwingEventLogger = jest.fn((_, eventName) => {
				if (eventName === "finalize") {
					throw new Error("eventLogger boom on finalize");
				}
			});

			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0, eventLogger: throwingEventLogger },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			// A throwing eventLogger on the "finalize" event must not prevent
			// finalize() from resolving, or leave isFinalizing()/isFinalized() stuck.
			context.finalize().then(() => {
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(true);
				expect(consoleErrorSpy).toHaveBeenCalled();

				consoleErrorSpy.mockRestore();
				done();
			});
		});

		it("should not get stuck when a custom eventLogger throws on the error event during finalize()", (done) => {
			const throwingEventLogger = jest.fn((_, eventName) => {
				if (eventName === "error") {
					throw new Error("eventLogger boom on error");
				}
			});

			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay: -1, refreshPeriod: 0, eventLogger: throwingEventLogger },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.reject(new Error("transport failed")));

			const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			context.finalize().catch((e) => {
				expect(e.message).toEqual("transport failed");
				expect(context.isFinalizing()).toEqual(false);
				expect(context.isFinalized()).toEqual(false);
				expect(context.pending()).toEqual(1);
				expect(consoleErrorSpy).toHaveBeenCalled();

				// Retry must still work — the flush must not be left permanently stuck.
				publisher.publish.mockReturnValue(Promise.resolve());

				context.finalize().then(() => {
					expect(context.isFinalized()).toEqual(true);

					consoleErrorSpy.mockRestore();
					done();
				});
			});
		});

		it("should keep a failed scheduled batch pending until another event schedules a flush", (done) => {
			jest.useFakeTimers("legacy");
			jest.spyOn(global, "setTimeout");

			const publishDelay = 100;
			const context = new Context(
				sdk,
				{ ...contextOptions, publishDelay, refreshPeriod: 0 },
				contextParams,
				getContextResponse
			);

			context.treatment("exp_test_ab");
			expect(context.pending()).toEqual(1);
			expect(setTimeout).toHaveBeenCalledTimes(1);

			publisher.publish.mockReturnValueOnce(Promise.reject(new Error("network error")));

			jest.advanceTimersByTime(publishDelay);

			Promise.resolve()
				.then(() => Promise.resolve())
				.then(() => {
					expect(context.pending()).toEqual(1);
					expect(setTimeout).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledTimes(1);

					context.track("goal1");
					expect(context.pending()).toEqual(2);
					expect(setTimeout).toHaveBeenCalledTimes(2);

					publisher.publish.mockReturnValueOnce(Promise.resolve());
					jest.advanceTimersByTime(publishDelay);

					return Promise.resolve().then(() => Promise.resolve());
				})
				.then(() => {
					expect(context.pending()).toEqual(0);
					expect(publisher.publish).toHaveBeenCalledTimes(2);

					done();
				});
		});
	});

	describe("override()", () => {
		it("should be callable before ready()", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);
			expect(context.isFinalized()).toEqual(false);

			context.override("exp_test_ab", 1);
			context.overrides({
				exp_test_ab: 2,
				exp_test_abc: 2,
				not_found: 3,
			});

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);
				expect(context.data()).toStrictEqual(getContextResponse);

				context.treatment("exp_test_ab");
				context.treatment("exp_test_abc");

				publisher.publish.mockReturnValue(Promise.resolve());

				jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

				context.publish().then(() => {
					expect(publisher.publish).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledWith(
						{
							publishedAt: 1611141535829,
							units: publishUnits,
							hashed: true,

							exposures: [
								{
									id: 1,
									name: "exp_test_ab",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 2,
									assigned: false,
									eligible: true,
									overridden: true,
									fullOn: false,
									custom: false,
									audienceMismatch: false,
									ruleOverride: false,
								},
								{
									id: 2,
									name: "exp_test_abc",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 2,
									assigned: false,
									eligible: true,
									overridden: true,
									fullOn: false,
									custom: false,
									audienceMismatch: false,
									ruleOverride: false,
								},
							],
						},
						sdk,
						context,
						undefined
					);

					done();
				});
			});
		});

		it("should clear assignment cache when override changes", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			context.override("exp_test_ab", 2);
			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.override("exp_test_ab", 2);
			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.override("exp_test_ab", 3);
			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(2);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 1,
								name: "exp_test_ab",
								unit: "session_id",
								exposedAt: 1611141535729,
								variant: 2,
								assigned: false,
								eligible: true,
								overridden: true,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 1,
								name: "exp_test_ab",
								unit: "session_id",
								exposedAt: 1611141535729,
								variant: 3,
								assigned: false,
								eligible: true,
								overridden: true,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should clear assignment cache when overriding computed assignment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);

			expect(context.treatment("exp_test_ab")).toEqual(expectedVariants["exp_test_ab"]);
			expect(context.pending()).toEqual(1);

			context.override("exp_test_ab", 9);
			expect(context.treatment("exp_test_ab")).toEqual(9);

			expect(context.pending()).toEqual(2);

			done();
		});
	});

	describe("customAssignment()", () => {
		it("should override natural assignment and set custom flag", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			context.customAssignment("exp_test_abc", 11);

			expect(context.pending()).toEqual(0); // should not queue exposures

			context.treatment("exp_test_abc");

			expect(context.pending()).toEqual(1);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 2,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_abc",
								overridden: false,
								unit: "session_id",
								variant: 11,
								fullOn: false,
								custom: true,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should not override full-on or non-eligible assignment", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			context.customAssignment("exp_test_not_eligible", 11);
			context.customAssignment("exp_test_fullon", 11);

			expect(context.pending()).toEqual(0); // should not queue exposures

			context.treatment("exp_test_not_eligible");
			context.treatment("exp_test_fullon");

			expect(context.pending()).toEqual(2);

			publisher.publish.mockReturnValue(Promise.resolve());

			context.publish().then(() => {
				expect(publisher.publish).toHaveBeenCalledWith(
					{
						publishedAt: 1611141535729,
						units: publishUnits,
						hashed: true,

						exposures: [
							{
								id: 3,
								assigned: true,
								eligible: false,
								exposedAt: 1611141535729,
								name: "exp_test_not_eligible",
								overridden: false,
								unit: "user_id",
								variant: 0,
								fullOn: false,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
							{
								id: 4,
								assigned: true,
								eligible: true,
								exposedAt: 1611141535729,
								name: "exp_test_fullon",
								overridden: false,
								unit: "session_id",
								variant: 2,
								fullOn: true,
								custom: false,
								audienceMismatch: false,
								ruleOverride: false,
							},
						],
					},
					sdk,
					context,
					undefined
				);

				done();
			});
		});

		it("should be callable before ready()", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, Promise.resolve(getContextResponse));
			expect(context.isReady()).toEqual(false);
			expect(context.isFailed()).toEqual(false);
			expect(context.isFinalized()).toEqual(false);

			context.customAssignment("exp_test_ab", 1);
			context.customAssignments({
				exp_test_ab: 2,
				exp_test_abc: 2,
				not_found: 3,
			});

			context.ready().then(() => {
				expect(context.isReady()).toEqual(true);
				expect(context.data()).toStrictEqual(getContextResponse);

				context.treatment("exp_test_ab");
				context.treatment("exp_test_abc");

				publisher.publish.mockReturnValue(Promise.resolve());

				jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

				context.publish().then(() => {
					expect(publisher.publish).toHaveBeenCalledTimes(1);
					expect(publisher.publish).toHaveBeenCalledWith(
						{
							publishedAt: 1611141535829,
							units: publishUnits,
							hashed: true,

							exposures: [
								{
									id: 1,
									name: "exp_test_ab",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 2,
									assigned: true,
									eligible: true,
									overridden: false,
									fullOn: false,
									custom: true,
									audienceMismatch: false,
									ruleOverride: false,
								},
								{
									id: 2,
									name: "exp_test_abc",
									unit: "session_id",
									exposedAt: 1611141535729,
									variant: 2,
									assigned: true,
									eligible: true,
									overridden: false,
									fullOn: false,
									custom: true,
									audienceMismatch: false,
									ruleOverride: false,
								},
							],
						},
						sdk,
						context,
						undefined
					);

					done();
				});
			});
		});

		it("should throw after finalized() call", (done) => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			expect(context.pending()).toEqual(1);

			context.finalize().then(() => {
				expect(() => context.customAssignment("exp_test_ab", 3)).toThrow(); // finalizing

				done();
			});

			expect(context.isFinalizing()).toEqual(true);
			expect(() => context.customAssignment("exp_test_ab", 3)).toThrow(); // finalizing
		});
	});
	describe("customFieldKeys()", () => {
		it("should return custom field keys", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);
			const keys = context.customFieldKeys();

			expect(context.isReady()).toEqual(true);
			expect(keys).toEqual([
				"country",
				"json_object",
				"json_array",
				"json_number",
				"json_string",
				"json_boolean",
				"json_null",
				"json_invalid",
				"languages",
				"text_field",
				"string_field",
				"number_field",
				"boolean_field",
				"false_boolean_field",
				"invalid_type_field",
			]);
		});
	});

	describe("customFieldValue()", () => {
		it("should return custom field value", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);
			const value = context.customFieldValue("exp_test_custom_fields", "country");

			expect(context.isReady()).toEqual(true);
			expect(value).toEqual("US,PT,ES");
		});

		it("should return parsed JSON fields", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.customFieldValue("exp_test_abc", "json_object")).toEqual({ 123: 1, 456: 0 });
			expect(context.customFieldValue("exp_test_abc", "json_array")).toEqual(["hello", "world"]);
			expect(context.customFieldValue("exp_test_abc", "json_number")).toEqual(123);
			expect(context.customFieldValue("exp_test_abc", "json_string")).toEqual("hello");
			expect(context.customFieldValue("exp_test_abc", "json_boolean")).toEqual(true);
			expect(context.customFieldValue("exp_test_abc", "json_null")).toEqual(null);
		});

		it("should return string and text fields", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.customFieldValue("exp_test_custom_fields", "text_field")).toEqual("hello text");
			expect(context.customFieldValue("exp_test_custom_fields", "string_field")).toEqual("hello string");
		});

		it("should return parsed number fields", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.customFieldValue("exp_test_custom_fields", "number_field")).toEqual(123);
		});

		it("should return parsed boolean fields", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.customFieldValue("exp_test_custom_fields", "boolean_field")).toEqual(true);
			expect(context.customFieldValue("exp_test_custom_fields", "false_boolean_field")).toEqual(false);
		});

		it("should log an error through eventLogger when JSON cannot be parsed", () => {
			const eventLogger = jest.fn();
			const errorSpy = jest.spyOn(console, "error");
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.customFieldValue("exp_test_abc", "json_invalid")).toEqual(null);
			const errors = eventLogger.mock.calls.filter(([, eventName]) => eventName === "error").map(([, , e]) => e);
			expect(errors).toHaveLength(1);
			expect(errors[0].message).toMatch(
				/^Failed to parse JSON custom field value 'json_invalid' for experiment 'exp_test_abc': /
			);
			expect(errorSpy).not.toHaveBeenCalled();
		});

		it("should log an error through eventLogger when a field type is invalid", () => {
			const eventLogger = jest.fn();
			const errorSpy = jest.spyOn(console, "error");
			const context = new Context(sdk, { ...contextOptions, eventLogger }, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);

			expect(context.customFieldValue("exp_test_custom_fields", "invalid_type_field")).toEqual(null);
			const errors = eventLogger.mock.calls.filter(([, eventName]) => eventName === "error").map(([, , e]) => e);
			expect(errors.map((e) => e.message)).toEqual([
				"Unknown custom field type 'invalid' for experiment 'exp_test_custom_fields' and key 'invalid_type_field' - you may need to upgrade to the latest SDK version",
			]);
			expect(errorSpy).not.toHaveBeenCalled();
		});
	});

	describe("customFieldValueType()", () => {
		it("should return custom field value type", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			expect(context.pending()).toEqual(0);
			const value = context.customFieldValueType("exp_test_custom_fields", "country");

			expect(context.isReady()).toEqual(true);
			expect(value).toEqual("string");
		});
	});

	describe("system attributes in audience evaluation", () => {
		const strictAudienceResponse = (filter) => ({
			...getContextResponse,
			experiments: getContextResponse.experiments.map((x) =>
				x.name === "exp_test_ab"
					? {
							...x,
							audienceStrict: true,
							trafficSplit: [0.0, 1.0],
							split: [0.0, 1.0],
							audience: JSON.stringify({ filter }),
					  }
					: x
			),
		});
		const environmentIs = (value) => [{ eq: [{ var: "environment" }, { value }] }];
		const applicationIs = (value) => [{ eq: [{ var: "application" }, { value }] }];

		afterEach(() => {
			client.getApplication.mockReturnValue({ name: "website", version: 0 });
			client.getEnvironment.mockReturnValue("production");
		});

		const exposureOf = (context, experimentName) => context._exposures.find((x) => x.name === experimentName);

		it("should match a strict audience on the configured environment", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("production"))
			);
			expect(context.treatment("exp_test_ab")).toEqual(1);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(false);
			expect(context.variableValue("banner.size", "default")).toEqual("large");
		});

		it("should match a strict audience on the configured application", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(applicationIs("website"))
			);
			expect(context.treatment("exp_test_ab")).toEqual(1);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(false);
		});

		it("should give variant 0 when a strict audience names another environment", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("staging"))
			);
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(true);
		});

		it("should give variant 0 when a strict audience names another application", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(applicationIs("mobile"))
			);
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(true);
		});

		it("should match full-on experiments on the configured environment instead of serving variant 0", () => {
			const response = strictAudienceResponse(environmentIs("production"));
			response.experiments = response.experiments.map((x) =>
				x.name === "exp_test_ab" ? { ...x, fullOnVariant: 1, split: [0.5, 0.5] } : x
			);
			const context = new Context(sdk, contextOptions, contextParams, response);
			expect(context.treatment("exp_test_ab")).toEqual(1);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(false);
			expect(exposureOf(context, "exp_test_ab").fullOn).toEqual(true);
		});

		it("should let a user-set environment win, set after creation", () => {
			const staging = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("staging"))
			);
			staging.attribute("environment", "staging");
			expect(staging.treatment("exp_test_ab")).toEqual(1);

			const production = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("production"))
			);
			production.attribute("environment", "staging");
			expect(production.treatment("exp_test_ab")).toEqual(0);
			expect(exposureOf(production, "exp_test_ab").audienceMismatch).toEqual(true);
		});

		it("should invalidate an assignment cached before the user set the environment", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("staging"))
			);
			expect(context.peek("exp_test_ab")).toEqual(0);

			context.attribute("environment", "staging");
			expect(context.peek("exp_test_ab")).toEqual(1);
			expect(context.treatment("exp_test_ab")).toEqual(1);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(false);
		});

		it("should invalidate a matching assignment once the user overrides the environment", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("production"))
			);
			expect(context.peek("exp_test_ab")).toEqual(1);

			context.attribute("environment", "staging");
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(true);
		});

		it("should let a user-set application win", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(applicationIs("mobile"))
			);
			context.attribute("application", "mobile");
			expect(context.treatment("exp_test_ab")).toEqual(1);
		});

		it("should let a user-set null environment win over the configured one", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse([{ null: { var: "environment" } }])
			);
			expect(context.peek("exp_test_ab")).toEqual(0);
			context.attribute("environment", null);
			expect(context.treatment("exp_test_ab")).toEqual(1);
		});

		it.each([
			["undefined", undefined],
			["null", null],
			["empty", ""],
		])("should leave environment out of the map when it is %s", (_, environmentName) => {
			client.getEnvironment.mockReturnValue(environmentName);
			const matching = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse(environmentIs("production"))
			);
			expect(matching.treatment("exp_test_ab")).toEqual(0);
			expect(exposureOf(matching, "exp_test_ab").audienceMismatch).toEqual(true);

			const absent = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse([{ null: { var: "environment" } }])
			);
			expect(absent.treatment("exp_test_ab")).toEqual(1);
			expect(absent._getAttributesMap()).toEqual({ application: "website" });
		});

		it("should leave application out of the map when its name is empty", () => {
			client.getApplication.mockReturnValue({ name: "", version: 0 });
			const context = new Context(sdk, contextOptions, contextParams, strictAudienceResponse(applicationIs("")));
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(context._getAttributesMap()).toEqual({ environment: "production" });
		});

		it.each([
			["a number", 3, {}],
			["a semver string", "1.2.3", {}],
			["a number, with includeSystemAttributes", 3, { includeSystemAttributes: true }],
			["a semver string, with includeSystemAttributes", "1.2.3", { includeSystemAttributes: true }],
		])("should not expose app_version to audiences when the application version is %s", (_, version, extra) => {
			client.getApplication.mockReturnValue({ name: "website", version });
			const context = new Context(
				sdk,
				{ ...contextOptions, ...extra },
				contextParams,
				strictAudienceResponse([{ eq: [{ var: "app_version" }, { value: version }] }])
			);
			expect(context.treatment("exp_test_ab")).toEqual(0);
			expect(exposureOf(context, "exp_test_ab").audienceMismatch).toEqual(true);
			expect(context._getAttributesMap()).toEqual({ application: "website", environment: "production" });
		});

		it("should still evaluate an app_version the user sets", () => {
			const context = new Context(
				sdk,
				contextOptions,
				contextParams,
				strictAudienceResponse([{ eq: [{ var: "app_version" }, { value: "1.2.3" }] }])
			);
			context.attribute("app_version", "1.2.3");
			expect(context.treatment("exp_test_ab")).toEqual(1);
		});

		it("should not report system attributes as user attributes", () => {
			const context = new Context(sdk, contextOptions, contextParams, getContextResponse);
			context.attribute("age", 25);
			expect(context.getAttributes()).toEqual({ age: 25 });
			expect(context.getAttribute("environment")).toBeUndefined();
		});

		it.each([
			["not set", {}],
			["false", { includeSystemAttributes: false }],
			["true", { includeSystemAttributes: true }],
		])("should evaluate with system attributes when includeSystemAttributes is %s", (_, extra) => {
			const options = { ...contextOptions, ...extra };
			const context = new Context(
				sdk,
				options,
				contextParams,
				strictAudienceResponse(environmentIs("production"))
			);
			expect(context.treatment("exp_test_ab")).toEqual(1);
		});
	});

	describe("includeSystemAttributes", () => {
		afterEach(() => {
			client.getApplication.mockReturnValue({ name: "website", version: 0 });
		});

		const publishedAttributeNames = (request) => (request.attributes ?? []).map((a) => a.name);

		it("should not include system attributes by default", (done) => {
			const defaultOptions = {
				publishDelay: -1,
				refreshPeriod: 0,
			};

			const context = new Context(sdk, defaultOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			context.publish().then(() => {
				const call = publisher.publish.mock.calls[0];
				const request = call[0];

				expect(request.attributes).toBeUndefined();

				done();
			});
		});

		it("should not publish application, environment or app_version even after they were used for evaluation", (done) => {
			client.getApplication.mockReturnValue({ name: "website", version: 3 });
			const response = {
				...getContextResponse,
				experiments: getContextResponse.experiments.map((x) =>
					x.name === "exp_test_ab"
						? {
								...x,
								audienceStrict: true,
								audience: JSON.stringify({
									filter: [{ eq: [{ var: "environment" }, { value: "production" }] }],
								}),
						  }
						: x
				),
			};
			const context = new Context(sdk, contextOptions, contextParams, response);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.attribute("custom_attr", "custom_value");
			expect(context.treatment("exp_test_ab")).toEqual(1);

			context.publish().then(() => {
				const request = publisher.publish.mock.calls[0][0];
				expect(request.attributes).toEqual([{ name: "custom_attr", value: "custom_value", setAt: timeOrigin }]);
				done();
			});
		});

		it("should include only sdk_name and sdk_version when includeSystemAttributes is true", (done) => {
			client.getApplication.mockReturnValue({ name: "website", version: 3 });
			const optionsWithSystemAttrs = {
				publishDelay: -1,
				refreshPeriod: 0,
				includeSystemAttributes: true,
			};

			const context = new Context(sdk, optionsWithSystemAttrs, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.treatment("exp_test_ab");

			context.publish().then(() => {
				const request = publisher.publish.mock.calls[0][0];

				expect(request.attributes).toEqual([
					{ name: "sdk_name", value: "absmartly-javascript-sdk", setAt: timeOrigin },
					{ name: "sdk_version", value: SDK_VERSION, setAt: timeOrigin },
				]);

				done();
			});
		});

		it("should prepend system attributes before user attributes", (done) => {
			const optionsWithSystemAttrs = {
				publishDelay: -1,
				refreshPeriod: 0,
				includeSystemAttributes: true,
			};

			const context = new Context(sdk, optionsWithSystemAttrs, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.attribute("custom_attr", "custom_value");
			context.treatment("exp_test_ab");

			context.publish().then(() => {
				const request = publisher.publish.mock.calls[0][0];

				expect(publishedAttributeNames(request)).toEqual(["sdk_name", "sdk_version", "custom_attr"]);
				expect(request.attributes[2].value).toEqual("custom_value");

				done();
			});
		});

		it("should stamp system attributes with the earliest event in the batch", (done) => {
			const optionsWithSystemAttrs = {
				publishDelay: -1,
				refreshPeriod: 0,
				includeSystemAttributes: true,
			};

			const context = new Context(sdk, optionsWithSystemAttrs, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 10);
			context.track("goal1");
			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 20);
			context.treatment("exp_test_ab");
			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context.publish().then(() => {
				const request = publisher.publish.mock.calls[0][0];
				expect(request.publishedAt).toEqual(timeOrigin + 100);

				const systemNames = ["sdk_name", "sdk_version"];
				for (const attrName of systemNames) {
					expect(request.attributes.find((a) => a.name === attrName).setAt).toEqual(timeOrigin + 10);
				}

				done();
			});
		});

		it("should not send a system attribute the user has set", (done) => {
			const optionsWithSystemAttrs = {
				publishDelay: -1,
				refreshPeriod: 0,
				includeSystemAttributes: true,
			};

			const context = new Context(sdk, optionsWithSystemAttrs, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.attribute("sdk_name", "custom-wrapper");
			context.treatment("exp_test_ab");
			jest.spyOn(Date, "now").mockImplementation(() => timeOrigin + 100);

			context.publish().then(() => {
				const request = publisher.publish.mock.calls[0][0];
				expect(request.attributes.filter((a) => a.name === "sdk_name")).toEqual([
					{ name: "sdk_name", value: "custom-wrapper", setAt: timeOrigin },
				]);
				expect(request.attributes.find((a) => a.name === "sdk_version")).toBeDefined();

				done();
			});
		});

		it("should publish system attributes without a native Set (IE 10)", (done) => {
			const optionsWithSystemAttrs = {
				publishDelay: -1,
				refreshPeriod: 0,
				includeSystemAttributes: true,
			};

			const context = new Context(sdk, optionsWithSystemAttrs, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.attribute("sdk_name", "custom-wrapper");
			context.treatment("exp_test_ab");

			const NativeSet = global.Set;
			global.Set = undefined;
			let publishing;
			try {
				publishing = context.publish();
			} finally {
				global.Set = NativeSet;
			}

			publishing.then(() => {
				expect(publisher.publish).toHaveBeenCalledTimes(1);
				const request = publisher.publish.mock.calls[0][0];
				expect(request.attributes.filter((a) => a.name === "sdk_name")).toEqual([
					{ name: "sdk_name", value: "custom-wrapper", setAt: timeOrigin },
				]);
				expect(request.attributes.find((a) => a.name === "sdk_version")).toBeDefined();

				done();
			});
		});

		it("should only include user attributes when includeSystemAttributes is not set", (done) => {
			const defaultOptions = {
				publishDelay: -1,
				refreshPeriod: 0,
			};

			const context = new Context(sdk, defaultOptions, contextParams, getContextResponse);
			publisher.publish.mockReturnValue(Promise.resolve());

			context.attribute("custom_attr", "custom_value");
			context.treatment("exp_test_ab");

			context.publish().then(() => {
				const call = publisher.publish.mock.calls[0];
				const request = call[0];

				expect(request.attributes).toEqual([
					{ name: "custom_attr", value: "custom_value", setAt: expect.any(Number) },
				]);

				done();
			});
		});
	});
});

describe("Context input handling and lifecycle regressions", () => {
	const contextOptions = {
		publishDelay: -1,
		refreshPeriod: 0,
	};

	const contextParams = {
		units: {
			session_id: "test-session",
		},
	};

	function newMockSDK() {
		const sdk = new SDK();
		const publisher = new ContextPublisher();
		const provider = new ContextDataProvider();

		sdk.getContextDataProvider.mockReturnValue(provider);
		sdk.getContextPublisher.mockReturnValue(publisher);
		sdk.getClient.mockReturnValue(new Client());
		sdk.getEventLogger.mockReturnValue(SDK.defaultEventLogger);

		return sdk;
	}

	describe("ready() error handling and readyError()", () => {
		it("should store error via readyError() when context fetch fails", async () => {
			const error = new Error("fetch failed");
			const context = new Context(newMockSDK(), contextOptions, contextParams, Promise.reject(error));
			await context.ready();

			expect(context.isFailed()).toBe(true);
			expect(context.readyError()).toBe(error);
		});

		it("should return null for readyError() when no failure", () => {
			const context = new Context(newMockSDK(), contextOptions, contextParams, { experiments: [] });
			expect(context.readyError()).toBe(null);
		});

		it("should allow treatment/peek/track calls after failed init without throwing", async () => {
			const error = new Error("fetch failed");
			const context = new Context(newMockSDK(), contextOptions, contextParams, Promise.reject(error));
			const result = await context.ready();

			expect(result).toBe(true);
			expect(context.isFailed()).toBe(true);
			expect(context.isReady()).toBe(true);

			expect(context.treatment("any_experiment")).toBe(0);
			expect(context.peek("any_experiment")).toBe(0);
			expect(context.variableValue("any_key", "fallback")).toBe("fallback");
			expect(context.peekVariableValue("any_key", "fallback")).toBe("fallback");
			expect(context.experiments()).toBeUndefined();
			expect(context.variableKeys()).toEqual({});

			expect(() => context.track("goal_name")).not.toThrow();
			expect(() => context.attribute("attr", "value")).not.toThrow();
		});

		it("should still resolve true and record the error when a custom eventLogger throws on init failure", async () => {
			const initError = new Error("fetch failed");
			const throwingEventLogger = jest.fn((_, eventName) => {
				if (eventName === "error") {
					throw new Error("eventLogger boom on error");
				}
			});

			const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			const context = new Context(
				newMockSDK(),
				{ ...contextOptions, eventLogger: throwingEventLogger },
				contextParams,
				Promise.reject(initError)
			);

			// The v2 migration guide promises ready() always resolves true; a
			// throwing observer on the "error" event must not turn that into a
			// rejection.
			const result = await context.ready();

			expect(result).toBe(true);
			expect(context.isFailed()).toBe(true);
			expect(context.readyError()).toBe(initError);
			expect(consoleErrorSpy).toHaveBeenCalled();

			consoleErrorSpy.mockRestore();
		});

		it("should not mark a successful init as failed when a custom eventLogger throws on the ready event", async () => {
			const throwingEventLogger = jest.fn((_, eventName) => {
				if (eventName === "ready") {
					throw new Error("eventLogger boom on ready");
				}
			});

			const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			const context = new Context(
				newMockSDK(),
				{ ...contextOptions, eventLogger: throwingEventLogger },
				contextParams,
				Promise.resolve({ experiments: [] })
			);

			// The success handler runs `this._logEvent("ready", data)`; an observer
			// exception there sits between a `.then()` and the constructor's own
			// `.catch()` on the same promise chain, so an unguarded throw would
			// incorrectly route through the failure branch and mark this a failed
			// init even though the fetch itself succeeded.
			const result = await context.ready();

			expect(result).toBe(true);
			expect(context.isFailed()).toBe(false);
			expect(context.readyError()).toBe(null);
			expect(consoleErrorSpy).toHaveBeenCalled();

			consoleErrorSpy.mockRestore();
		});
	});

	describe("variable resolution over experiment arrays", () => {
		it("should handle unknown variable keys without error", () => {
			const context = new Context(
				newMockSDK(),
				contextOptions,
				{
					units: { session_id: "e791e240fcd3df7d238cfc285f475e8152fcc0ec" },
				},
				{
					experiments: [
						{
							id: 1,
							name: "exp_test",
							iteration: 1,
							unitType: "session_id",
							seedHi: 3603515,
							seedLo: 233373850,
							split: [0.5, 0.5],
							trafficSeedHi: 449867249,
							trafficSeedLo: 455443629,
							trafficSplit: [0.0, 1.0],
							fullOnVariant: 0,
							audience: null,
							audienceStrict: false,
							variants: [
								{ name: "A", config: null },
								{ name: "B", config: '{"color":"red"}' },
							],
							customFieldValues: null,
						},
					],
				}
			);

			expect(context.variableValue("nonexistent_key", "default")).toBe("default");
		});
	});

	describe("error logging routed through eventLogger", () => {
		it("should route custom field parse errors through eventLogger, not the console", () => {
			const eventLogger = jest.fn();
			const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			const sdk = newMockSDK();
			sdk.getEventLogger.mockReturnValue(eventLogger);
			const context = new Context(
				sdk,
				{ publishDelay: -1, refreshPeriod: 0, eventLogger },
				{ units: { session_id: "test" } },
				{
					experiments: [
						{
							id: 1,
							name: "exp",
							iteration: 1,
							unitType: "session_id",
							seedHi: 1,
							seedLo: 1,
							split: [1],
							trafficSeedHi: 1,
							trafficSeedLo: 1,
							trafficSplit: [0, 1],
							fullOnVariant: 0,
							audience: null,
							audienceStrict: false,
							variants: [{ name: "A", config: null }],
							customFieldValues: [{ name: "bad_json", value: "{invalid", type: "json" }],
						},
					],
				}
			);

			context.customFieldValue("exp", "bad_json");
			expect(errorSpy).not.toHaveBeenCalled();
			const errors = eventLogger.mock.calls.filter(([, eventName]) => eventName === "error").map(([, , e]) => e);
			expect(errors).toHaveLength(1);
			expect(errors[0].message).toMatch(
				/^Failed to parse JSON custom field value 'bad_json' for experiment 'exp': /
			);
			errorSpy.mockRestore();
		});

		it("should route variant config parse errors through eventLogger", () => {
			const eventLogger = jest.fn();
			const sdk = newMockSDK();
			sdk.getEventLogger.mockReturnValue(eventLogger);

			const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

			const context = new Context(
				sdk,
				{ publishDelay: -1, refreshPeriod: 0, eventLogger },
				{ units: { session_id: "test" } },
				{
					experiments: [
						{
							id: 1,
							name: "exp_bad_config",
							iteration: 1,
							unitType: "session_id",
							seedHi: 1,
							seedLo: 1,
							split: [1],
							trafficSeedHi: 1,
							trafficSeedLo: 1,
							trafficSplit: [0, 1],
							fullOnVariant: 0,
							audience: null,
							audienceStrict: false,
							variants: [{ name: "A", config: "{invalid json}" }],
							customFieldValues: null,
						},
					],
				}
			);

			expect(errorSpy).not.toHaveBeenCalled();
			expect(eventLogger).toHaveBeenCalledWith(context, "error", expect.any(Error));
			errorSpy.mockRestore();
		});
	});

	describe("finalizing state", () => {
		it("should expose isFinalizing/isFinalized as false before finalize", () => {
			const sdk = newMockSDK();
			sdk.getEventLogger.mockReturnValue(jest.fn());

			const context = new Context(
				sdk,
				{ publishDelay: -1, refreshPeriod: 0 },
				{ units: { session_id: "test" } },
				{ experiments: [] }
			);

			expect(context.isFinalizing()).toBe(false);
			expect(context.isFinalized()).toBe(false);
		});
	});

	describe("attribute map caching", () => {
		it("should return correct attributes after multiple attribute() calls", () => {
			const sdk = newMockSDK();
			sdk.getEventLogger.mockReturnValue(jest.fn());

			const context = new Context(
				sdk,
				{ publishDelay: -1, refreshPeriod: 0 },
				{ units: { session_id: "test" } },
				{ experiments: [] }
			);

			context.attribute("age", 25);
			context.attribute("country", "US");

			const attrs = context.getAttributes();
			expect(attrs).toEqual({ age: 25, country: "US" });
		});
	});

	describe("getOptions() returns a shallow copy", () => {
		it("should not allow mutation of internal options", () => {
			const sdk = newMockSDK();
			sdk.getEventLogger.mockReturnValue(jest.fn());

			const originalOptions = { publishDelay: 100, refreshPeriod: 0 };
			const context = new Context(sdk, originalOptions, { units: { session_id: "test" } }, { experiments: [] });

			const opts = context.getOptions();
			opts.publishDelay = 9999;

			expect(context.getOptions().publishDelay).toBe(100);
		});
	});
});
