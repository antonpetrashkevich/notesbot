import { stack } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { updateParagraphText } from "../../services/paragraphs.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";

export default function editParagraph({ paragraph, borderColor, backgroundColor, textColor, pageLayer }) {
	let textEdited = paragraph.text;

	return {
		path: "#edit",
		config: () => ({
			...layouts.base("start", "center"),
			children: [
				{
					width: "min(640px, 100%)",
					height: "100%",
					padding: "0.5rem",
					...layouts.column("start", "start", "1rem"),
					children: [
						components.inputs.textArea({
							width: "100%",
							flexGrow: 1,
							border: `1px solid ${borderColor}`,
							backgroundColor,
							color: textColor,
							resize: "none",
							text: paragraph.text,
							oninput: function (event) {
								textEdited = event.target.value;
								this.layer.widgets.get("save-button").update();
							},
						}),
						{
							width: "100%",
							...layouts.row("end", "center", "1rem"),
							children: [
								components.buttons.form({
									text: "Cancel",
									onclick: function () {
										stack.pop();
									},
								}),
								{
									id: "save-button",
									config: () =>
										components.buttons.form({
											priority: "primary",
											disabled: !textEdited.trim(),
											text: "Save",
											onclick: async function () {
												try {
													stack.pop();
													updateParagraphText(paragraph.id, textEdited).catch((e) => dispatchFirebaseError(e, { layer: pageLayer }));
												} catch (e) {
													dispatchFirebaseError(e, { layer: pageLayer });
												}
											},
										}),
								},
							],
						},
					],
				},
			],
		}),
	};
}