import { stack, store } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { swapTreeNodeOrder } from "../../services/notebook.js";
import { components } from "../../ui/components/index.js";
import moveToFolderLayer from "./move_to_folder.js";
import modalRename from "./modal_rename.js";
import modalDeleteItem from "./modal_delete_item.js";

export default function modalItemMenu({ cid, children, notebookTimestamp, pageLayer }) {
	return {
		path: "#menu",
		hidePrior: false,
		config: () =>
			components.modals.menu({
				buttons: [
					store.tree[cid].order > 0
						? components.buttons.menu({
								text: "Move Up",
								onclick: async function () {
									await stack.pop();
									stack.updateAll({ type: "loading", loading: true, layer: pageLayer });
									const neighborId = children[children.indexOf(cid) - 1];
									try {
										await swapTreeNodeOrder(cid, neighborId, -1, notebookTimestamp);
										stack.updateAll({ type: "loading", loading: false, layer: pageLayer });
									} catch (e) {
										dispatchFirebaseError(e, { layer: pageLayer });
									}
								},
							})
						: null,
					store.tree[cid].order < children.length - 1
						? components.buttons.menu({
								text: "Move Down",
								onclick: async function () {
									await stack.pop();
									stack.updateAll({ type: "loading", loading: true, layer: pageLayer });
									const neighborId = children[children.indexOf(cid) + 1];
									try {
										await swapTreeNodeOrder(cid, neighborId, 1, notebookTimestamp);
										stack.updateAll({ type: "loading", loading: false, layer: pageLayer });
									} catch (e) {
										dispatchFirebaseError(e, { layer: pageLayer });
									}
								},
							})
						: null,
					components.buttons.menu({
						text: "Move to Folder",
						onclick: function () {
							stack.replace(moveToFolderLayer({ cid, targetFolderId: "root", notebookTimestamp, pageLayer }));
						},
					}),
					components.buttons.menu({
						text: "Rename",
						onclick: function () {
							stack.replace(modalRename({ cid, notebookTimestamp, pageLayer }));
						},
					}),
					components.buttons.menu({
						priority: "danger",
						text: "Delete",
						onclick: function () {
							stack.replace(modalDeleteItem({ cid, notebookTimestamp, pageLayer }));
						},
					}),
				],
			}),
	};
}