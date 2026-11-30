import { appName, stack, store, theme, updateMetaTags } from "xpl_kit";
import { MAX_ATTACHED_FILES, MAX_ATTACHED_SIZE, MAX_STORAGE_QUOTA, PARAGRAPHS_LIMIT, RECENT_NOTES_KEY, RECENT_NOTES_LIMIT } from "../../core/config.js";
import { treeNodeExists } from "../../utils/tree.js";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { addParagraph, listenNoteParagraphs } from "../../services/paragraphs.js";
import { downloadNoteFile, uploadNoteFiles } from "../../services/storage.js";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { styles } from "../../ui/styles/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";
import folderLayer from "../folder/folder.js";
import expandParagraphLayer from "./expand_paragraph.js";
import editParagraphLayer from "./edit_paragraph.js";
import linkNoteLayer from "./link_note.js";
import imageViewerLayer from "./image_viewer.js";
import audioPlayerLayer from "./audio_player.js";
import videoPlayerLayer from "./video_player.js";
import modalInvalidFiles from "./modal_invalid_files.js";
import modalFilterColor from "./modal_filter_color.js";
import modalParagraphColor from "./modal_paragraph_color.js";
import modalDeleteParagraph from "./modal_delete_paragraph.js";

export default function note(path = "", noteId) {
	let pageLayer;
	let errorRuntime = false;
	let errorNetwork = false;
	let errorAccessDenied = false;
	const errorNotFound = false;
	let errorOutOfSync = false;
	const loading = false;
	const paragraphs = [];
	let paragraphsListener;
	let limitParagraphs = true;
	let filterParagraphColor;
	let filterParagraphQuery;
	let addParagraphText;
	let filesAttached;

	return {
		path,
		meta: () => ({
			title: `${store.tree[noteId].name} | ${appName}`,
			description: "Note page.",
		}),
		onPush: function () {
			pageLayer = this;
			paragraphsListener = listenNoteParagraphs(
				noteId,
				(decryptedList) => {
					paragraphs.length = 0;
					paragraphs.push(...decryptedList);
					this.widgets.get("paragraphs").update();
				},
				(e) => {
					dispatchFirebaseError(e, { layer: pageLayer, detectOutOfSync: false });
				},
			);

			let recentNotes = JSON.parse(window.localStorage.getItem(RECENT_NOTES_KEY)) || [];
			recentNotes = recentNotes.filter((id) => id !== noteId);
			recentNotes.unshift(noteId);
			if (recentNotes.length > RECENT_NOTES_LIMIT) {
				recentNotes = recentNotes.slice(0, RECENT_NOTES_LIMIT);
			}
			window.localStorage.setItem(RECENT_NOTES_KEY, JSON.stringify(recentNotes));
		},
		onPop: function () {
			if (paragraphsListener) {
				paragraphsListener();
			}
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
			} else if (message.type === "tree") {
				if (!treeNodeExists(noteId)) {
					errorOutOfSync = true;
					this.widgets.get("blocker").update();
				} else {
					updateMetaTags(this.meta());
					this.widgets.get("header").update();
				}
			} else if (message.type === "upload" && message.noteId === noteId) {
				this.widgets.get("uploads").update();
			} else if (message.type === "download") {
				this.widgets.get(`file-actions-${message.fileId}`)?.update();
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
								leading: components.button({
									backgroundHoverColor: colors[theme][palette.base](3),
									color: colors.foreground.secondary(),
									href: "/",
									child: components.glyphs.icon({
										fontSize: "1.25rem",
										ligature: "home",
									}),
									onclick: function () {
										stack.push(folderLayer("/", "root"));
									},
								}),
								title: store.tree[noteId].name,
							}),
					},
					{
						width: "min(640px, 100%)",
						padding: "0.5rem",
						...layouts.column("start", "start", "1rem"),
						children: [
							{
								id: "add-paragraph-input",
								config: components.inputs.textArea({
									height: "16rem",
									oninput: function (event) {
										addParagraphText = event.target.value;
										pageLayer.widgets.get("add-button").update();
									},
								}),
							},
							{
								id: "files-attached",
								config: () => ({
									width: "100%",
									...layouts.column("start", "start", "0.5rem"),
									display: filesAttached ? "flex" : "none",
									children: filesAttached?.map((f) => ({
										width: "100%",
										text: f.name,
									})),
								}),
							},
							{
								width: "100%",
								...layouts.row("end", "center", "1rem"),
								children: [
									{
										id: "files-input",
										config: {
											tag: "input",
											display: "none",
											type: "file",
											multiple: true,
											onchange: function (event) {
												const filesSelected = [];
												let sizeTotal = 0;
												for (const file of event.target.files) {
													filesSelected.push(file);
													sizeTotal += file.size;
												}
												if (filesSelected.length > MAX_ATTACHED_FILES || sizeTotal > MAX_ATTACHED_SIZE) {
													stack.push(
														modalInvalidFiles({
															description: "Maximum 8 files, 1GB total",
														}),
													);
												} else if (store.notebook.quotas?.storage?.used + sizeTotal > MAX_STORAGE_QUOTA) {
													stack.push(
														modalInvalidFiles({
															description: "10 GB limit reached. Delete existing files to free up space.",
															note: "Limit update could take up to 24 hours.",
														}),
													);
												} else {
													filesAttached = filesSelected;
													this.layer.widgets.get("files-attached").update();
													this.layer.widgets.get("attach_button").update();
												}
											},
										},
									},
									{
										id: "attach_button",
										config: () =>
											components.buttons.form({
												ligature: filesAttached ? "attach_file_off" : "attach_file",
												text: filesAttached ? "Detach" : "Attach",
												onclick: function () {
													if (filesAttached) {
														filesAttached = undefined;
														this.layer.widgets.get("files-attached").update();
														this.layer.widgets.get("attach_button").update();
													} else {
														stack.at(-1).widgets.get("files-input").domElement.click();
													}
												},
											}),
									},
									{
										id: "add-button",
										config: () =>
											components.buttons.form({
												priority: "primary",
												disabled: !addParagraphText?.trim(),
												text: "Add",
												onclick: async function () {
													const text = addParagraphText;
													addParagraphText = undefined;
													this.update();
													this.layer.widgets.get("add-paragraph-input").domElement.value = "";
													if (filesAttached) {
														const filesToUpload = filesAttached;
														filesAttached = undefined;
														this.layer.widgets.get("files-attached").update();
														this.layer.widgets.get("attach_button").update();
														try {
															const files = await uploadNoteFiles(noteId, filesToUpload);
															addParagraph(noteId, text, files).catch((e) => dispatchFirebaseError(e, { layer: pageLayer }));
														} catch (e) {
															dispatchFirebaseError(e, { layer: pageLayer });
														}
													} else {
														try {
															addParagraph(noteId, text).catch((e) => dispatchFirebaseError(e, { layer: pageLayer }));
														} catch (e) {
															dispatchFirebaseError(e, { layer: pageLayer });
														}
													}
												},
											}),
									},
								],
							},
							{
								id: "uploads",
								config: () => ({
									width: "100%",
									...layouts.column("start", "start", "0.5rem"),
									display: store.uploads[noteId] ? "flex" : "none",
									children: store.uploads[noteId]?.map((fu) => ({
										id: `file-upload-${fu.id}`,
										config: () => ({
											width: "100%",
											height: "1rem",
											backgroundColor: colors[theme][palette.base](3),
											...layouts.row(),
											children: [
												{
													width: `max(5%, ${fu.completed}%)`,
													height: "100%",
													backgroundColor: colors[theme][palette.base](5),
												},
											],
										}),
									})),
								}),
							},
							{
								id: "filter-paragraphs",
								config: () => ({
									width: "100%",
									padding: "0 0.25rem 0 0",
									border: `1px solid ${colors[theme][palette.base](6)}`,
									borderRadius: "0.5rem",
									...layouts.row("start", "center"),
									children: [
										{
											tag: "input",
											flexGrow: 1,
											padding: "0.5rem",
											border: "none",
											backgroundColor: "inherit",
											fontFamily: "inherit",
											fontSize: "1rem",
											lineHeight: 1.5,
											color: "inherit",
											appearance: "none",
											type: "text",
											placeholder: "Search",
											value: filterParagraphQuery,
											onfocus: function () {
												this.domElement.style.outline = "none";
											},
											oninput: function (event) {
												filterParagraphQuery = event.target.value;
												this.layer.widgets.get("paragraphs").update();
											},
										},
										components.button({
											backgroundHoverColor: colors[theme][filterParagraphColor || palette.base](3),
											padding: "0.25rem",
											child: components.glyphs.icon({
												fontSize: "1.25rem",
												color: filterParagraphColor ? colors[theme][filterParagraphColor](9) : colors.foreground.secondary(),
												ligature: "palette",
											}),
											onclick: function () {
												stack.push(
													modalFilterColor((color) => {
														filterParagraphColor = color;
														pageLayer.widgets.get("filter-paragraphs").update();
														pageLayer.widgets.get("paragraphs").update();
													}),
												);
											},
										}),
										components.button({
											backgroundHoverColor: colors[theme][palette.base](3),
											padding: "0.25rem",
											child: components.glyphs.icon({
												fontSize: "1.25rem",
												color: colors.foreground.secondary(),
												ligature: "cancel",
											}),
											onclick: function () {
												filterParagraphColor = undefined;
												filterParagraphQuery = undefined;
												this.layer.widgets.get("filter-paragraphs").update();
												this.layer.widgets.get("paragraphs").update();
											},
										}),
									],
								}),
							},
							{
								id: "paragraphs",
								config: () => ({
									width: "100%",
									...layouts.column("start", "start", "1rem"),
									children: [
										...paragraphs
											.slice(0, limitParagraphs && !filterParagraphColor && !filterParagraphQuery ? PARAGRAPHS_LIMIT : paragraphs.length)
											.filter((p) => {
												if (!filterParagraphColor && !filterParagraphQuery) {
													return true;
												}
												if (filterParagraphColor && filterParagraphColor !== p.color) {
													return false;
												}
												if (!filterParagraphQuery) {
													return true;
												}
												const q = filterParagraphQuery.toLowerCase();
												if (p.text?.toLowerCase().includes(q)) {
													return true;
												}
												for (const nid of p.notes || []) {
													if (nid === noteId) continue;
													if (store.tree[nid].name.toLowerCase().includes(q)) {
														return true;
													}
												}
												for (const file of p.files || []) {
													if (file.name.toLowerCase().includes(q)) {
														return true;
													}
												}
												return false;
											})
											.map((paragraph) => {
												let borderColor, backgroundColor, textColor, dateColor, buttonColor, buttonBackgroundHoverColor, fileBackgroundColor, fileTextColor, fileButtonColor, fileButtonBackgroundHoverColor;
												if (paragraph.color) {
													borderColor = colors[theme][paragraph.color](7);
													backgroundColor = colors[theme][paragraph.color](3);
													textColor = colors[theme][paragraph.color](12);
													dateColor = colors[theme][paragraph.color](11);
													buttonColor = colors[theme][paragraph.color](11);
													buttonBackgroundHoverColor = colors[theme][paragraph.color](5);
													fileBackgroundColor = colors[theme][paragraph.color](4);
													fileTextColor = colors[theme][paragraph.color](11);
													fileButtonColor = colors[theme][paragraph.color](11);
													fileButtonBackgroundHoverColor = colors[theme][paragraph.color](6);
												} else {
													borderColor = colors[theme][palette.base](7);
													backgroundColor = undefined;
													textColor = undefined;
													dateColor = colors.foreground.secondary();
													buttonColor = colors.foreground.secondary();
													buttonBackgroundHoverColor = colors[theme][palette.base](3);
													fileBackgroundColor = colors[theme][palette.base](2);
													fileTextColor = colors.foreground.secondary();
													fileButtonColor = colors.foreground.secondary();
													fileButtonBackgroundHoverColor = colors[theme][palette.base](4);
												}
												return {
													id: `paragraph-${paragraph.id}`,
													config: {
														width: "100%",
														padding: "0.5rem",
														border: `1px solid ${borderColor}`,
														borderRadius: "0.5rem",
														backgroundColor,
														color: textColor,
														...layouts.column("start", "start", "1rem"),
														children: [
															paragraph.text
																? {
																		display: "-webkit-box",
																		width: "100%",
																		whiteSpace: "pre-wrap",
																		wordBreak: "break-word",
																		webkitLineClamp: 16,
																		webkitBoxOrient: "vertical",
																		overflow: "hidden",
																		text: paragraph.text,
																	}
																: null,
															paragraph.files
																? {
																		width: "100%",
																		...layouts.column("start", "start", "0.5rem"),
																		children: paragraph.files.map((f) => ({
																			width: "100%",
																			padding: "0.25rem 0.25rem 0.25rem 0.5rem",
																			borderRadius: "0.5rem",
																			backgroundColor: fileBackgroundColor,
																			...layouts.row("space-between", "center"),
																			children: [
																				{
																					minWidth: 0,
																					fontWeight: 600,
																					color: fileTextColor,
																					...styles.unselectable(),
																					whiteSpace: "nowrap",
																					overflow: "hidden",
																					textOverflow: "ellipsis",
																					text: f.name,
																				},
																				{
																					id: `file-actions-${f.id}`,
																					config: () => ({
																						...layouts.row("start", "center"),
																						children: [
																							!store.downloads[f.id]
																								? components.button({
																										backgroundHoverColor: fileButtonBackgroundHoverColor,
																										child: components.glyphs.icon({
																											fontSize: "1.25rem",
																											color: fileButtonColor,
																											ligature: "cloud_download",
																										}),
																										onclick: () => downloadNoteFile(f),
																									})
																								: null,
																							store.downloads[f.id]?.status === "downloading"
																								? components.glyphs.spinner({
																										width: "2.25rem",
																										height: "2.25rem",
																										padding: "0.5rem",
																										color: fileButtonColor,
																									})
																								: null,
																							store.downloads[f.id]?.status === "ready" && store.downloads[f.id].file.type.startsWith("image")
																								? components.button({
																										backgroundHoverColor: fileButtonBackgroundHoverColor,
																										child: components.glyphs.icon({
																											fontSize: "1.25rem",
																											color: fileButtonColor,
																											ligature: "image",
																										}),
																										onclick: () => stack.push(imageViewerLayer(store.downloads[f.id].file)),
																									})
																								: null,
																							store.downloads[f.id]?.status === "ready" && store.downloads[f.id].file.type.startsWith("audio")
																								? components.button({
																										backgroundHoverColor: fileButtonBackgroundHoverColor,
																										child: components.glyphs.icon({
																											fontSize: "1.25rem",
																											color: fileButtonColor,
																											ligature: "play_circle",
																										}),
																										onclick: () => stack.push(audioPlayerLayer(store.downloads[f.id].file)),
																									})
																								: null,
																							store.downloads[f.id]?.status === "ready" && store.downloads[f.id].file.type.startsWith("video")
																								? components.button({
																										backgroundHoverColor: fileButtonBackgroundHoverColor,
																										child: components.glyphs.icon({
																											fontSize: "1.25rem",
																											color: fileButtonColor,
																											ligature: "play_circle",
																										}),
																										onclick: () => stack.push(videoPlayerLayer(store.downloads[f.id].file)),
																									})
																								: null,
																							store.downloads[f.id]?.status === "ready"
																								? components.button({
																										backgroundHoverColor: fileButtonBackgroundHoverColor,
																										child: components.glyphs.icon({
																											fontSize: "1.25rem",
																											color: fileButtonColor,
																											ligature: "download",
																										}),
																										onclick: function () {
																											const url = URL.createObjectURL(store.downloads[f.id].file);
																											const a = document.createElement("a");
																											a.href = url;
																											a.download = store.downloads[f.id].file.name;
																											a.click();
																											requestAnimationFrame(() => URL.revokeObjectURL(url));
																										},
																									})
																								: null,
																						],
																					}),
																				},
																			],
																		})),
																	}
																: null,
															paragraph.notes.filter((nid) => store.tree[nid].parent !== "deleted").length > 1
																? {
																		width: "100%",
																		...layouts.column("start", "start", "0.5rem"),
																		children: paragraph.notes
																			.filter((nid) => store.tree[nid].parent !== "deleted" && nid !== noteId)
																			.map((nid) =>
																				components.textLink({
																					color: colors.foreground.textLink(),
																					href: `/note/${nid}`,
																					text: store.tree[nid].name,
																					onclick: function () {
																						stack.push(note(`/note/${nid}`, nid));
																					},
																				}),
																			),
																	}
																: null,
															{
																width: "100%",
																...layouts.row("space-between", "center", "1rem"),
																children: [
																	{
																		fontSize: "0.875rem",
																		color: dateColor,
																		...styles.unselectable(),
																		text: new Date(paragraph.timestamp * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
																	},
																	{
																		...layouts.row(),
																		children: [
																			components.button({
																				backgroundHoverColor: buttonBackgroundHoverColor,
																				child: components.glyphs.icon({
																					fontSize: "1.25rem",
																					color: buttonColor,
																					ligature: "expand_content",
																				}),
																				onclick: () => stack.push(expandParagraphLayer({ paragraph, backgroundColor, textColor })),
																			}),
																			components.button({
																				backgroundHoverColor: buttonBackgroundHoverColor,
																				child: components.glyphs.icon({
																					fontSize: "1.25rem",
																					color: buttonColor,
																					ligature: "content_copy",
																				}),
																				onclick: () => navigator.clipboard.writeText(paragraph.text),
																			}),
																			components.button({
																				backgroundHoverColor: buttonBackgroundHoverColor,
																				child: components.glyphs.icon({
																					fontSize: "1.25rem",
																					color: buttonColor,
																					ligature: "link",
																				}),
																				onclick: () => stack.push(linkNoteLayer({ paragraph, targetFolderId: "root", pageLayer })),
																			}),
																			components.button({
																				backgroundHoverColor: buttonBackgroundHoverColor,
																				child: components.glyphs.icon({
																					fontSize: "1.25rem",
																					color: buttonColor,
																					ligature: "palette",
																				}),
																				onclick: () => stack.push(modalParagraphColor({ paragraphId: paragraph.id, pageLayer })),
																			}),
																			components.button({
																				backgroundHoverColor: buttonBackgroundHoverColor,
																				child: components.glyphs.icon({
																					fontSize: "1.25rem",
																					color: buttonColor,
																					ligature: "edit",
																				}),
																				onclick: () => stack.push(editParagraphLayer({ paragraph, borderColor, backgroundColor, textColor, pageLayer })),
																			}),
																			components.button({
																				backgroundHoverColor: buttonBackgroundHoverColor,
																				child: components.glyphs.icon({
																					fontSize: "1.25rem",
																					color: buttonColor,
																					ligature: "delete",
																				}),
																				onclick: () => stack.push(modalDeleteParagraph({ paragraph, noteId, pageLayer })),
																			}),
																		],
																	},
																],
															},
														],
													},
												};
											}),
										!filterParagraphColor && !filterParagraphQuery && limitParagraphs && paragraphs.length > PARAGRAPHS_LIMIT
											? components.button({
													width: "100%",
													height: "2.5rem",
													padding: "0 0.75rem",
													backgroundColor: colors[theme][palette.base](3),
													backgroundHoverColor: colors[theme][palette.base](4),
													color: colors.foreground.secondary(),
													onclick: function () {
														limitParagraphs = false;
														this.layer.widgets.get("paragraphs").update();
													},
													child: {
														fontWeight: 600,
														text: "More",
													},
												})
											: null,
									],
								}),
							},
						],
					},
				],
			}),
		},
	};
}