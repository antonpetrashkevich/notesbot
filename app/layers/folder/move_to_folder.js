import { stack, store, theme } from "xpl_kit";
import { getChildIds } from "../../utils/tree.js";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { moveTreeNode } from "../../services/notebook.js";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";

export default function moveToFolder({ cid, targetFolderId, notebookTimestamp, pageLayer }) {
	return {
		path: `#moveto-${targetFolderId}`,
		config: () => {
			const children = getChildIds(targetFolderId, (id) => id !== cid && store.tree[id].type === "folder");
			return {
				...layouts.base("start", "center"),
				children: [
					components.shell.header({
						leading: components.button({
							backgroundHoverColor: colors[theme][palette.base](3),
							color: colors.foreground.secondary(),
							child: components.glyphs.icon({
								fontSize: "1.25rem",
								ligature: "close",
							}),
							onclick: async function () {
								let steps = 0;
								for (let i = stack.length - 1; i > 0; i--) {
									if (stack.at(i) === pageLayer) {
										break;
									}
									steps += 1;
								}
								await stack.pop(steps);
							},
						}),
						title: `Move to ${targetFolderId === "root" ? "Home" : store.tree[targetFolderId].name}`,
						trailing: components.buttons.form({
							priority: "primary",
							smallViewportGrow: false,
							text: "Move",
							onclick: async function () {
								let steps = 0;
								for (let i = stack.length - 1; i > 0; i--) {
									if (stack.at(i) === pageLayer) {
										break;
									}
									steps += 1;
								}
								await stack.pop(steps);
								stack.updateAll({ type: "loading", loading: true, layer: pageLayer });
								try {
									const order = Object.keys(store.tree).filter((id) => store.tree[id].parent === targetFolderId).length;
									await moveTreeNode(cid, targetFolderId, order, notebookTimestamp);
									stack.updateAll({ type: "loading", loading: false, layer: pageLayer });
								} catch (e) {
									dispatchFirebaseError(e, { layer: pageLayer });
								}
							},
						}),
					}),
					{
						flexGrow: 1,
						width: "min(640px, 100%)",
						padding: "0.5rem",
						...layouts.column("center", "center", "1rem"),
						children: children.map((childId) =>
							components.buttons.menu({
								size: "l",
								text: store.tree[childId].name,
								onclick: function () {
									stack.push(moveToFolder({ cid, targetFolderId: childId, notebookTimestamp, pageLayer }));
								},
							}),
						),
					},
				],
			};
		},
	};
}