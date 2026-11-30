import { appName, stack, store, theme } from "xpl_kit";
import { MAIN_KEY_NAME } from "../core/config.js";
import { resolveCurrentPath } from "../core/navigation.js";
import { decrypt, deriveKeyHash, hashToKey } from "../utils/crypto.js";
import { saveKeyToIDB } from "../utils/idb.js";
import { decryptNotebookTree } from "../utils/tree.js";
import { signOutUser } from "../services/auth.js";
import { palette } from "alba";
import { colors } from "../ui/colors/index.js";
import { layouts } from "../ui/layouts/index.js";
import { components } from "../ui/components/index.js";

export default function keyphrase(path = "") {
	let pageLayer;
	let errorRuntime = false;
	let errorNetwork = false;
	let errorAccessDenied = false;
	const errorNotFound = false;
	const errorOutOfSync = false;
	let loading = false;
	let keyphraseValid = true;

	return {
		path,
		meta: () => ({
			title: `Keyphrase | ${appName}`,
			description: "Keyphrase page.",
		}),
		onPush: function () {
			pageLayer = this;
		},
		update: function (message) {
			if (message.type === "error_runtime") {
				errorRuntime = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_network") {
				errorNetwork = true;
				this.widgets.get("blocker").update();
			} else if (message.type === "error_access_denied") {
				errorAccessDenied = true;
				this.widgets.get("blocker").update();
			}
		},
		config: {
			id: "page",
			config: () => ({
				padding: "0.5rem",
				...layouts.base("center", "center"),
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
								loadingText: "Building the encryption key... This may take over a minute on older devices.",
							}),
					},
					{
						width: "min(640px, 100%)",
						padding: "0.75rem",
						border: `1px solid ${colors[theme][palette.base](7)}`,
						borderRadius: "0.5rem",
						...layouts.column("center", "start", "2rem"),
						children: [
							{
								fontSize: "2rem",
								fontWeight: 600,
								text: "Keyphrase",
							},
							{
								...layouts.column("start", "start", "0.5rem"),
								width: "100%",
								children: [
									{
										fontWeight: 600,
										text: "Your keyphrase",
									},
									{
										id: "keyphrase-hint",
										config: () => ({
											display: keyphraseValid ? "none" : "block",
											fontWeight: 500,
											color: colors.foreground.danger(),
											text: "Invalid",
										}),
									},
									{
										id: "keyphrase-input",
										config: components.inputs.text({
											border: `1px solid ${colors[theme][palette.base](7)}`,
											password: true,
											maxlength: 64,
										}),
									},
								],
							},
							{
								width: "100%",
								...layouts.row("end", "center", "1rem"),
								children: [
									components.buttons.form({
										text: "Log out",
										onclick: function () {
											signOutUser();
										},
									}),
									components.buttons.form({
										priority: "primary",
										text: "Save",
										onclick: async function () {
											loading = true;
											pageLayer.widgets.get("blocker").update();

											let hash;
											try {
												hash = await deriveKeyHash(this.layer.widgets.get("keyphrase-input").domElement.value, store.notebook.salt.toUint8Array());
											} catch (e) {
												console.error(e);
												errorRuntime = true;
												pageLayer.widgets.get("blocker").update();
												return;
											}

											try {
												const derivedKey = await hashToKey(hash);
												await decrypt(derivedKey, store.notebook.keytest.iv.toUint8Array(), store.notebook.keytest.data.toUint8Array());
												store.key = derivedKey;
												await saveKeyToIDB(MAIN_KEY_NAME, store.key);
												store.tree = await decryptNotebookTree(store.notebook.tree, store.key);
												if (stack.at(-1) === pageLayer) {
													resolveCurrentPath();
													store.notebookInitialized = true;
												}
											} catch (e) {
												keyphraseValid = false;
												loading = false;
												pageLayer.widgets.get("page").update();
											}
										},
									}),
								],
							},
						],
					},
				],
			}),
		},
	};
}