import { stack, store } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { deleteTreeNode } from "../../services/notebook.js";
import { components } from "../../ui/components/index.js";

export default function modalDeleteItem({ cid, notebookTimestamp, pageLayer }) {
	return {
		path: "#delete",
		hidePrior: false,
		config: () =>
			components.modals.prompt({
				title: store.tree[cid].type === "note" ? "Delete note" : "Delete folder",
				description: "You won't be able to restore it.",
				note: "Consider moving it to 'Archive' folder instead — create one if you don’t have it yet.",
				buttons: [
					components.buttons.form({
						priority: "danger",
						text: "Delete",
						onclick: async function () {
							await stack.pop();
							stack.updateAll({ type: "loading", loading: true, layer: pageLayer });
							try {
								await deleteTreeNode(cid, notebookTimestamp);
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