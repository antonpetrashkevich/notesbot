import { appName } from "xpl_kit";
import { signOutUser } from "../services/auth.js";
import { layouts } from "../ui/layouts/index.js";
import { components } from "../ui/components/index.js";

export default function notebookDeleted(path = "") {
	let errorRuntime = false;
	let errorNetwork = false;
	let errorAccessDenied = false;
	const errorNotFound = false;
	const errorOutOfSync = false;
	const loading = false;

	return {
		path,
		meta: () => ({
			title: `Notebook Deleted | ${appName}`,
			description: "Notebook deleted.",
		}),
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
				...layouts.column("center", "center", "2rem"),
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
					{
						text: "Your notebook will be permanently deleted within 30 days. You'll be able to create a new one afterward.",
					},
					{
						width: "100%",
						...layouts.row("center"),
						children: [
							components.buttons.form({
								text: "Log out",
								onclick: function () {
									signOutUser();
								},
							}),
						],
					},
				],
			}),
		},
	};
}