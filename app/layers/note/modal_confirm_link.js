import { stack } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { linkParagraphToNote } from "../../services/paragraphs.js";
import { components } from "../../ui/components/index.js";

export default function modalConfirmLink({ paragraphId, targetNoteId, pageLayer }) {
	return {
		path: "#confirm",
		hidePrior: false,
		config: () =>
			components.modals.prompt({
				title: "Link Note",
				description: "Are you sure?",
				buttons: [
					components.buttons.form({
						priority: "primary",
						text: "Link",
						onclick: async function () {
							let steps = 0;
							for (let i = stack.length - 1; i > 0; i--) {
								if (stack.at(i) === pageLayer) {
									break;
								}
								steps += 1;
							}
							await stack.pop(steps);
							try {
								linkParagraphToNote(paragraphId, targetNoteId).catch((e) => dispatchFirebaseError(e, { layer: pageLayer }));
							} catch (e) {
								dispatchFirebaseError(e, { layer: pageLayer });
							}
						},
					}),
				],
			}),
	};
}