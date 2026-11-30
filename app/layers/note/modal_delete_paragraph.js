import { stack } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { deleteParagraphFromNote } from "../../services/paragraphs.js";
import { components } from "../../ui/components/index.js";

export default function modalDeleteParagraph({ paragraph, noteId, pageLayer }) {
	return {
		path: "#delete",
		hidePrior: false,
		config: () =>
			components.modals.prompt({
				title: "Delete",
				description: paragraph.notes.length > 1 ? "Linked copies will not be affected." : "You won't be able to restore it.",
				buttons: [
					components.buttons.form({
						priority: "danger",
						text: "Delete",
						onclick: function () {
							stack.pop();
							try {
								deleteParagraphFromNote(paragraph, noteId).catch((e) => dispatchFirebaseError(e, { layer: pageLayer }));
							} catch (e) {
								dispatchFirebaseError(e, { layer: pageLayer });
							}
						},
					}),
				],
			}),
	};
}