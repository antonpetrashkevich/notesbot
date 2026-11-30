import { stack, store, theme } from "xpl_kit";
import { getChildIds } from "../../utils/tree.js";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";
import modalConfirmLink from "./modal_confirm_link.js";

export default function linkNote({ paragraph, targetFolderId, pageLayer }) {
	return {
		path: `#link-${targetFolderId}`,
		config: () => {
			const children = getChildIds(targetFolderId, (id) => !paragraph.notes.includes(id));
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
						title: "Link note",
					}),
					{
						flexGrow: 1,
						width: "min(640px, 100%)",
						padding: "0.5rem",
						...layouts.column("center", "center", "1rem"),
						children: children.map((cid) =>
							components.buttons.menu({
								size: "l",
								text: store.tree[cid].name,
								onclick: function () {
									if (store.tree[cid].type === "folder") {
										stack.push(linkNote({ paragraph, targetFolderId: cid, pageLayer }));
									} else if (store.tree[cid].type === "note") {
										stack.push(modalConfirmLink({ paragraphId: paragraph.id, targetNoteId: cid, pageLayer }));
									}
								},
							}),
						),
					},
				],
			};
		},
	};
}