import type { PublishParams } from "./publisher";

const MIB = 1024 * 1024;
const TARGET_BYTES = 9 * MIB;
const MAX_BYTES = 10 * MIB;
const MAX_MESSAGES = 9000;
const MAX_CONSECUTIVE_REJECTIONS = 2;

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

export function exceedsPublishLimit(request: PublishParams, bytes: number) {
	const count = (request.goals?.length || 0) + (request.exposures?.length || 0);
	return bytes > (count === 1 ? MAX_BYTES : TARGET_BYTES);
}

export function tooLarge(message: string, local = false) {
	return Object.assign(new Error(message), { status: 413, local });
}

export function publishBatches(
	request: PublishParams,
	send: (batch: PublishParams) => Promise<unknown>,
	accepted: (batch: PublishParams, start: number, end: number) => void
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

	function publishRange(start: number, end: number): Promise<void> {
		if (end - start > batchLimit) {
			const cut = start + batchLimit;
			return publishRange(start, cut).then(() => publishRange(cut, end));
		}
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
				accepted(batch, start, end);
			},
			(error) => {
				if (error?.status !== 413) throw error;
				if (end - start > 1) {
					const mid = start + Math.ceil((end - start) / 2);
					if (!error.local) batchLimit = mid - start;
					return publishRange(start, mid).then(() => publishRange(mid, end));
				}
				failure = error;
				if (!error.local && ++rejected >= MAX_CONSECUTIVE_REJECTIONS) throw error;
				return undefined;
			}
		);
	}

	function next(start: number): Promise<void> {
		let end = start;
		let bytes = envelopeBytes;
		while (end < total && end - start < batchLimit) {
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
			if (end < total) return next(end);
			if (failure) throw failure;
			return undefined;
		});
	}

	return next(0);
}
