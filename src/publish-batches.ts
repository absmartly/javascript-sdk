import type { PublishParams } from "./publisher";

const MIB = 1024 * 1024;
const TARGET_BYTES = 9 * MIB;
const MAX_BYTES = 10 * MIB;
const MAX_MESSAGES = 9000;
const MAX_CONSECUTIVE_REJECTIONS = 2;
const MAX_ATTEMPTS_AFTER_413 = 32;

export function publishBytes(json: string): number {
	let bytes = json.length;
	for (let i = 0; i < json.length; ++i) {
		const code = json.charCodeAt(i);
		if (code < 128) continue;
		if (code < 2048) {
			bytes++;
		} else if (code >= 0xd800 && code <= 0xdbff && (json.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
			bytes += 2;
			i++;
		} else {
			bytes += 2;
		}
	}
	return bytes;
}

export function exceedsPublishLimit(bytes: number) {
	return bytes > MAX_BYTES;
}

export function tooLarge(message: string, local = false) {
	return Object.assign(new Error(message), { status: 413, local });
}

export function publishBatches(
	request: PublishParams,
	send: (batch: PublishParams) => Promise<unknown>,
	accepted: (batch: PublishParams, start: number, end: number) => void,
	deferred = { exposures: 0, goals: 0, skip: 0 }
): Promise<void> {
	const exposures = request.exposures || [];
	const goals = request.goals || [];
	const total = exposures.length + goals.length;
	const limit = Math.max(1, Math.floor(MAX_MESSAGES / Math.max(1, request.units.length)));
	let envelopeBytes = 0;
	if (total > 1) {
		const envelope = { ...request, goals: undefined, exposures: undefined };
		envelopeBytes = publishBytes(JSON.stringify(envelope));
		if (envelopeBytes >= MAX_BYTES) throw tooLarge("Publish metadata exceeds the collector size limit", true);
	}
	let batchLimit = limit;
	let failure: Error | undefined;
	let rejected = 0;
	let remoteFailure: Error | undefined;
	let remainingAttempts = MAX_ATTEMPTS_AFTER_413;
	let retrying = false;
	const previousExposures = deferred.exposures;
	const previousGoals = deferred.goals;

	function publishRange(start: number, end: number): Promise<void> {
		if (end - start > batchLimit) {
			const cut = start + batchLimit;
			return publishRange(start, cut).then(() => publishRange(cut, end));
		}
		if (remoteFailure && remainingAttempts-- === 0) throw remoteFailure;
		let batch = request;
		if (start !== 0 || end !== total) {
			batch = { ...request };
			if (start < exposures.length) batch.exposures = exposures.slice(start, end);
			else delete batch.exposures;
			if (end > exposures.length)
				batch.goals = goals.slice(Math.max(0, start - exposures.length), end - exposures.length);
			else delete batch.goals;
		}
		return Promise.resolve(send(batch)).then(
			() => {
				if (rejected) batchLimit = limit;
				rejected = 0;
				if (retrying) {
					const exposureCount = Math.max(0, Math.min(end, exposures.length) - start);
					deferred.exposures -= exposureCount;
					deferred.goals -= end - start - exposureCount;
				}
				accepted(batch, start, end);
			},
			(error) => {
				if (error?.status !== 413) throw error;
				if (!error.local) remoteFailure = error;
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
				const item = exposure ? exposures[end] : goals[end - exposures.length];
				const prefix = end === start || end === exposures.length ? (exposure ? ',"exposures":[]' : ',"goals":[]') : ",";
				bytes += prefix.length + publishBytes(JSON.stringify(item));
				if (end > start && bytes > TARGET_BYTES) break;
			}
			end++;
		}
		return publishRange(start, end).then(() => {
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

	const fresh = previousGoals
		? next(previousExposures, exposures.length).then(() => next(exposures.length + previousGoals, total))
		: next(previousExposures, total);
	return fresh
		.then(() => {
			const count = previousExposures + previousGoals;
			if (!count) return undefined;
			retrying = true;
			const start = (deferred.skip || 0) % count;
			deferred.skip = start;
			return retry(start, count).then(() => {
				deferred.skip = 0;
				return retry(0, start);
			});
		})
		.then(() => {
			if (failure) throw failure;
		});
}
