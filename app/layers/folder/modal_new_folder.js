import { stack } from "xpl_kit";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { createTreeNode } from "../../services/notebook.js";
import { colors } from "../../ui/colors/index.js";
import { styles } from "../../ui/styles/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";

export default function modalNewFolder({ folderId, childrenCount, notebookTimestamp, pageLayer }) {
	let nameValid = true;

	return {
		path: "#newfolder",
		hidePrior: false,
		config: () =>
			components.modalCloseBackground({
				...styles.modalCloseBackground(),
				child: {
					...styles.modal(),
					...layouts.column("start", "start", "1rem"),
					children: [
						{
							width: "100%",
							...layouts.column("start", "start", "0.5rem"),
							children: [
								{
									fontWeight: 600,
									text: "Name",
								},
								{
									id: "new-folder-name-hint",
									config: () => ({
										display: nameValid ? "none" : "block",
										fontWeight: 500,
										color: colors.foreground.danger(),
										text: "Required",
									}),
								},
								{
									id: "new-folder-name-input",
									config: components.inputs.text({
										maxlength: "64",
									}),
								},
							],
						},
						{
							width: "100%",
							...layouts.row("end"),
							children: [
								components.buttons.form({
									priority: "primary",
									text: "Create",
									onclick: async function () {
										nameValid = true;
										const rawName = this.layer.widgets.get("new-folder-name-input").domElement.value?.trim();
										if (!rawName) {
											nameValid = false;
										}
										this.layer.widgets.get("new-folder-name-hint").update();
										if (!nameValid) {
											return;
										}
										await stack.pop();
										stack.updateAll({ type: "loading", loading: true, layer: pageLayer });
										try {
											await createTreeNode("folder", folderId, childrenCount, rawName, notebookTimestamp);
											stack.updateAll({ type: "loading", loading: false, layer: pageLayer });
										} catch (e) {
											dispatchFirebaseError(e, { layer: pageLayer });
										}
									},
								}),
							],
						},
					],
				},
			}),
	};
}