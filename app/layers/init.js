import { store } from "xpl_kit";
import { MAIN_KEY_NAME } from "../core/config.js";
import { startAuthSession } from "../core/session.js";
import { loadKeyFromIDB } from "../utils/idb.js";
import { initFirebase } from "../services/firebase.js";
import { layouts } from "../ui/layouts/index.js";
import { components } from "../ui/components/index.js";

export default function init(path = "") {
	let errorRuntime = false;
	let errorNetwork = false;
	let errorAccessDenied = false;
	const errorNotFound = false;
	const errorOutOfSync = false;
	const loading = true;

	return {
		path,
		onPush: async function () {
			if (!store.initialized) {
				store.initialized = true;
				initFirebase();
				store.key = await loadKeyFromIDB(MAIN_KEY_NAME);
				startAuthSession();
			}
		},
		update: function (message) {
			if (message.type === "error_runtime") {
				errorRuntime = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_network") {
				errorNetwork = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_access_denied") {
				errorAccessDenied = true;
				this.widgets.get("blocker").update();
			}
		},
		config: {
			id: "page",
			config: () => ({
				width: "100%",
				height: "100%",
				padding: "1rem",
				...layouts.row("center", "center"),
				children: [
					{
						id: "blocker",
						config: () =>
							components.blockers.common({
								errorRuntime,
								errorNetwork,
								errorAccessDenied,
								errorNotFound,
								errorOutOfSync,
								loading,
							}),
					},
				],
			}),
		},
	};
}