import type { PublishParams } from "./publisher";

const MIB = 1024 * 1024;
const TARGET_BYTES = 9 * MIB;
export const MAX_BYTES = 10 * MIB;
const MAX_MESSAGES = 9000;
const MAX_CONSECUTIVE_REJECTIONS = 2;
const MAX_SPLIT_ATTEMPTS = 33;

export function publishBytes(json: string): number {
	let bytes = json.length;
	for (let i = 0; i < json.length; ++i) {
		const code = json.charCodeAt(i);
		if (code < 128) continue;
		bytes += code < 2048 ? 1 : 2;
		if (code >= 0xd800 && code <= 0xdbff && (json.charCodeAt(i + 1) & 0xfc00) === 0xdc00) i++;
	}
	return bytes;
}

export class EncodedPublish {
	[key: string]: unknown;
	constructor(readonly json: string) {}
}

export function tooLarge(message: string, local = false) {
	return Object.assign(new Error(message), { status: 413, local });
}

export function createPublishState() {
	return { exposures: 0, goals: 0, skip: 0, priority: false, turn: 0, goalsFirst: false };
}

export function publishBatches(
	request: PublishParams,
	send: (batch: PublishParams, body?: EncodedPublish) => Promise<unknown>,
	accepted: (batch: PublishParams, start: number, end: number) => void,
	deferred = createPublishState()
): Promise<void> {
	const exposures = request.exposures || [];
	const goals = request.goals || [];
	const total = exposures.length + goals.length;
	const limit = Math.max(1, Math.floor(MAX_MESSAGES / Math.max(1, request.units.length)));
	const wireGoals = total > 1 ? goals.map((goal) => JSON.stringify(goal)) : [];
	const envelope = total > 1 ? JSON.stringify({ ...request, goals: undefined, exposures: undefined }) : "";
	const envelopeBytes = publishBytes(envelope);
	if (envelopeBytes >= MAX_BYTES) throw tooLarge("Publish metadata exceeds the collector size limit", true);
	let batchLimit = limit;
	let failure: Error | undefined;
	let rejected = 0;
	let remoteFailure: Error | undefined;
	let attempts = 0;
	const previousExposures = deferred.exposures;
	const previousGoals = deferred.goals;
	const count = previousExposures + previousGoals;
	const reserve = count > 0 && (deferred.priority || total === 1);
	let retrying = reserve;
	deferred.priority = false;
	let startRetry = count ? (deferred.skip || 0) % count : 0;
	if (reserve) {
		const turn = deferred.turn || 0;
		const both = previousExposures > 0 && previousGoals > 0;
		const goal = !previousExposures || (both && turn % 2 === 0);
		const cursor = both ? Math.floor(turn / 2) : turn;
		startRetry = goal ? previousExposures + (cursor % previousGoals) : cursor % previousExposures;
		const cycle = both ? 2 * Math.max(previousGoals, previousExposures) : count;
		deferred.turn = turn ? turn - 1 : cycle - 1;
	}
	deferred.skip = startRetry;

	function publishRange(start: number, end: number): Promise<void> {
		if (end - start > batchLimit) {
			const cut = start + batchLimit;
			return publishRange(start, cut).then(() => publishRange(cut, end));
		}
		if (remoteFailure && attempts >= MAX_SPLIT_ATTEMPTS) throw remoteFailure;
		attempts++;
		let batch = request;
		if (start !== 0 || end !== total) {
			batch = { ...request };
			if (start < exposures.length) batch.exposures = exposures.slice(start, end);
			else delete batch.exposures;
			if (end > exposures.length)
				batch.goals = goals.slice(Math.max(0, start - exposures.length), end - exposures.length);
			else delete batch.goals;
		}
		let body: EncodedPublish | undefined;
		if (envelope) {
			let json = envelope.slice(0, -1);
			if (batch.exposures) json += `,"exposures":${JSON.stringify(batch.exposures)}`;
			if (batch.goals) {
				const items = wireGoals.slice(Math.max(0, start - exposures.length), end - exposures.length);
				json += `,"goals":[${items.join(",")}]`;
			}
			body = new EncodedPublish(`${json}}`);
		}
		return Promise.resolve(send(batch, body)).then(
			() => {
				if (rejected) batchLimit = limit;
				rejected = 0;
				if (retrying) {
					const exposureCount = Math.max(0, Math.min(end, exposures.length) - start);
					deferred.exposures -= exposureCount;
					deferred.goals -= end - start - exposureCount;
				}
				accepted(batch !== request && body ? JSON.parse(body.json) : batch, start, end);
			},
			(error) => {
				if (error?.status !== 413) throw error;
				if (!error.local) remoteFailure = error;
				if (!retrying) {
					deferred.goalsFirst = start < exposures.length;
					if (count) deferred.priority = true;
				}
				if (end - start > 1) {
					const mid = start + Math.ceil((end - start) / 2);
					if (!error.local) batchLimit = mid - start;
					return publishRange(start, mid).then(() => publishRange(mid, end));
				}
				failure = error;
				if (retrying) deferred.skip++;
				else if (start < exposures.length) deferred.exposures++;
				else deferred.goals++;
				if (!error.local && ++rejected >= MAX_CONSECUTIVE_REJECTIONS) throw error;
				return undefined;
			}
		);
	}

	function next(start: number, limitIndex: number): Promise<void> {
		if (start === limitIndex) return Promise.resolve();
		let end = start;
		let bytes = envelopeBytes;
		while (end < limitIndex && end - start < batchLimit) {
			if (total > 1) {
				const exposure = end < exposures.length;
				const index = end - exposures.length;
				const itemBytes = publishBytes(exposure ? JSON.stringify(exposures[end]) : wireGoals[index]);
				const prefix = end === start || end === exposures.length ? (exposure ? ',"exposures":[]' : ',"goals":[]') : ",";
				bytes += prefix.length + itemBytes;
				if (end > start && bytes > TARGET_BYTES) break;
			}
			end++;
		}
		return publishRange(start, end).then(() => {
			for (let i = Math.max(start - exposures.length, 0); i < end - exposures.length; i++) wireGoals[i] = "";
			if (end < limitIndex) return next(end, limitIndex);
			return undefined;
		});
	}

	function retry(start: number, end: number) {
		if (previousExposures === exposures.length || end <= previousExposures) return next(start, end);
		const gap = exposures.length - previousExposures;
		if (start >= previousExposures) return next(start + gap, end + gap);
		return next(start, previousExposures).then(() => next(exposures.length, end + gap));
	}

	function fresh() {
		retrying = false;
		if (deferred.goalsFirst && goals.length > previousGoals && exposures.length > previousExposures) {
			return next(exposures.length + previousGoals, total).then(() => next(previousExposures, exposures.length));
		}
		return previousGoals
			? next(previousExposures, exposures.length).then(() => next(exposures.length + previousGoals, total))
			: next(previousExposures, total);
	}

	const first = reserve ? retry(startRetry, startRetry + 1).then(fresh) : fresh();
	return first
		.then(() => {
			if (!count) return undefined;
			retrying = true;
			return retry(startRetry + (reserve ? 1 : 0), count).then(() => {
				deferred.skip = 0;
				return retry(0, startRetry);
			});
		})
		.then(() => {
			if (failure) throw failure;
		});
}
