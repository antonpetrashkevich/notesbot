import { stack } from "xpl_kit";

export function dispatchFirebaseError(e, { layer = null, detectOutOfSync = true } = {}) {
	console.error(e);
	if (e.code === "unavailable" || e.code === "deadline-exceeded" || e.code === "storage/retry-limit-exceeded") {
		stack.updateAll({
			type: "error_network",
			error: e,
			layer,
		});
	} else if (e.code === "unauthenticated" || e.code === "permission-denied" || e.code === "storage/unauthorized" || e.code === "storage/unauthenticated") {
		stack.updateAll({
			type: "error_access_denied",
			error: e,
			layer,
		});
	} else if (detectOutOfSync && (e.code === "invalid-argument" || e.code === "not-found" || e.code === "already-exists" || e.code === "out-of-range")) {
		stack.updateAll({
			type: "error_out_of_sync",
			error: e,
			layer,
		});
	} else {
		stack.updateAll({
			type: "error_runtime",
			error: e,
			layer,
		});
	}
}