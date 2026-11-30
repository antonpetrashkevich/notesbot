import { appName, stack, store, theme, updateMetaTags } from "xpl_kit";
import { getChildIds, treeNodeExists } from "../../utils/tree.js";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";
import noteLayer from "../note/note.js";
import searchLayer from "./search.js";
import modalMenu from "./modal_menu.js";
import modalAddMenu from "./modal_add_menu.js";
import modalItemMenu from "./modal_item_menu.js";

export default function folder(path = "", folderId) {
	let pageLayer;
	let errorRuntime = false;
	let errorNetwork = false;
	let errorAccessDenied = false;
	const errorNotFound = false;
	let errorOutOfSync = false;
	let loading = false;
	let children = getChildIds(folderId);

	return {
		path,
		meta: () => ({
			title: `${folderId === "root" ? "Home" : store.tree[folderId].name} | ${appName}`,
			description: "Folder page.",
		}),
		onPush: function () {
			pageLayer = this;
		},
		update: function (message) {
			if (message.layer && message.layer !== pageLayer) return;
			if (message.type === "error_runtime") {
				errorRuntime = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_network") {
				errorNetwork = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_access_denied") {
				errorAccessDenied = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_out_of_sync") {
				errorOutOfSync = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "loading") {
				loading = message.loading;
				this.widgets.get("blocker").update();
			} else if (message.type === "tree") {
				if (!treeNodeExists(folderId)) {
					errorOutOfSync = true;
					this.widgets.get("blocker").update();
				} else {
					updateMetaTags(this.meta());
					children = getChildIds(folderId);
					this.widgets.get("header").update();
					this.widgets.get("tree").update();
				}
			}
		},
		config: {
			id: "page",
			config: () => ({
				...layouts.base("start", "center"),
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
						id: "header",
						config: () =>
							components.shell.header({
								leading:
									folderId === "root"
										? null
										: components.button({
												backgroundHoverColor: colors[theme][palette.base](3),
												color: colors.foreground.secondary(),
												href: "/",
												child: components.glyphs.icon({
													fontSize: "1.25rem",
													ligature: "home",
												}),
												onclick: function () {
													stack.push(folder("/", "root"));
												},
											}),
								title: folderId === "root" ? "Home" : store.tree[folderId].name,
							}),
					},
					{
						id: "tree",
						config: () => ({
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
											stack.push(folder(`/folder/${cid}`, cid));
										} else if (store.tree[cid].type === "note") {
											stack.push(noteLayer(`/note/${cid}`, cid));
										}
									},
									oncontextmenu: function () {
										const notebookTimestamp = store.notebook.timestamp.toMillis();
										stack.push(modalItemMenu({ cid, children, notebookTimestamp, pageLayer }));
									},
								}),
							),
						}),
					},
					{
						position: "fixed",
						bottom: "1rem",
						left: "1rem",
						zIndex: 10,
						...layouts.column("start", "start", "1rem"),
						children: [
							components.buttons.floating({
								ligature: "menu",
								onclick: function () {
									const notebookTimestamp = store.notebook.timestamp.toMillis();
									stack.push(modalMenu({ notebookTimestamp, pageLayer }));
								},
							}),
						],
					},
					{
						position: "fixed",
						bottom: "1rem",
						right: "1rem",
						zIndex: 10,
						...layouts.column("start", "start", "1rem"),
						children: [
							components.buttons.floating({
								ligature: "search",
								onclick: function () {
									stack.push(searchLayer(folderId));
								},
							}),
							components.buttons.floating({
								priority: "primary",
								ligature: "add_2",
								onclick: function () {
									const notebookTimestamp = store.notebook.timestamp.toMillis();
									stack.push(modalAddMenu({ folderId, childrenCount: children.length, notebookTimestamp, pageLayer }));
								},
							}),
						],
					},
				],
			}),
		},
	};
}