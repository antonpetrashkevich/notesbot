import { stack } from "xpl_kit";
import { components } from "../../ui/components/index.js";
import modalNewFolder from "./modal_new_folder.js";
import modalNewNote from "./modal_new_note.js";

export default function modalAddMenu({ folderId, childrenCount, notebookTimestamp, pageLayer }) {
	return {
		path: "#name",
		hidePrior: false,
		config: () =>
			components.modals.menu({
				buttons: [
					components.buttons.menu({
						text: "New Folder",
						onclick: () => stack.replace(modalNewFolder({ folderId, childrenCount, notebookTimestamp, pageLayer })),
					}),
					components.buttons.menu({
						text: "New Note",
						onclick: () => stack.replace(modalNewNote({ folderId, childrenCount, notebookTimestamp, pageLayer })),
					}),
				],
			}),
	};
}