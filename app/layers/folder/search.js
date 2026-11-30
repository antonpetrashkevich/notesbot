import { stack, store, theme } from "xpl_kit";
import { RECENT_NOTES_KEY } from "../../core/config.js";
import { getChildIds } from "../../utils/tree.js";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";
import folderLayer from "./folder.js";
import noteLayer from "../note/note.js";

export default function search(folderId) {
	let filterTreeQuery;

	return {
		path: "#search",
		config: () => ({
			...layouts.base("start", "center"),
			children: [
				components.shell.header({
					gapTrailing: "0.5rem",
					leading: components.button({
						backgroundHoverColor: colors[theme][palette.base](3),
						color: colors.foreground.secondary(),
						child: components.glyphs.icon({
							fontSize: "1.25rem",
							ligature: "close",
						}),
						onclick: async function () {
							await stack.pop();
						},
					}),
					trailing: {
						id: "filter-tree",
						config: () => ({
							flexGrow: 1,
							padding: "0 0.25rem 0 0",
							border: "none",
							borderRadius: "0.5rem",
							backgroundColor: colors[theme][palette.base](3),
							...layouts.row("start", "center"),
							children: [
								{
									tag: "input",
									flexGrow: 1,
									padding: "0.5rem",
									border: "none",
									borderRadius: "0.5rem",
									backgroundColor: "inherit",
									fontFamily: "inherit",
									fontSize: "1rem",
									lineHeight: 1.5,
									color: "inherit",
									appearance: "none",
									type: "text",
									placeholder: "Search",
									onfocus: function () {
										this.domElement.style.outline = "none";
									},
									oninput: function (event) {
										filterTreeQuery = event.target.value;
										this.layer.widgets.get("tree").update();
									},
								},
								components.button({
									backgroundHoverColor: colors[theme][palette.base](5),
									padding: "0.25rem",
									child: components.glyphs.icon({
										fontSize: "1.25rem",
										color: colors.foreground.secondary(),
										ligature: "cancel",
									}),
									onclick: function () {
										filterTreeQuery = undefined;
										this.layer.widgets.get("filter-tree").update();
										this.layer.widgets.get("tree").update();
									},
								}),
							],
						}),
					},
				}),
				{
					id: "tree",
					config: () => {
						const nodesFiltered = [];
						if (filterTreeQuery) {
							const queue = [folderId];
							while (queue.length > 0) {
								const parentId = queue.shift();
								const childIds = getChildIds(parentId);
								for (const cid of childIds) {
									if (store.tree[cid].name.toLowerCase().includes(filterTreeQuery.toLowerCase())) {
										nodesFiltered.push(cid);
									}
									if (store.tree[cid].type === "folder") {
										queue.push(cid);
									}
								}
							}
						} else {
							nodesFiltered.push(...(JSON.parse(window.localStorage.getItem(RECENT_NOTES_KEY)) || []));
						}
						return {
							flexGrow: 1,
							width: "min(640px, 100%)",
							padding: "0.5rem",
							...layouts.column(filterTreeQuery ? "start" : "center", "center", "1rem"),
							children: nodesFiltered.map((nid) =>
								components.buttons.menu({
									size: "l",
									text: store.tree[nid].name,
									onclick: function () {
										if (store.tree[nid].type === "folder") {
											stack.push(folderLayer(`/folder/${nid}`, nid));
										} else if (store.tree[nid].type === "note") {
											stack.push(noteLayer(`/note/${nid}`, nid));
										}
									},
								}),
							),
						};
					},
				},
			],
		}),
	};
}