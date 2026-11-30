import { stack } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { deleteNotebookAccount } from "../../services/notebook.js";
import { components } from "../../ui/components/index.js";

export default function modalDeleteAccount({ notebookTimestamp, pageLayer }) {
	return {
		path: "#delete",
		hidePrior: false,
		config: () =>
			components.modals.prompt({
				title: "Delete account",
				description: "Are you sure?",
				note: "Your account and all it's data will be permanently deleted in 30 days. Contact support before then to stop the process.",
				buttons: [
					components.buttons.form({
						priority: "danger",
						text: "Delete",
						onclick: async function () {
							await stack.pop();
							stack.updateAll({ type: "loading", loading: true, layer: pageLayer });
							try {
								await deleteNotebookAccount(notebookTimestamp);
								stack.updateAll({ type: "loading", loading: false, layer: pageLayer });
							} catch (e) {
								dispatchFirebaseError(e, { layer: pageLayer });
							}
						},
					}),
				],
			}),
	};
}