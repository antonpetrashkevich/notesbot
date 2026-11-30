import { appName, store, theme } from "xpl_kit";
import { MAIN_KEY_NAME } from "../core/config.js";
import { deriveKeyHash, encrypt, hashToKey } from "../utils/crypto.js";
import { saveKeyToIDB } from "../utils/idb.js";
import { dispatchFirebaseError } from "../utils/errors.js";
import { signOutUser } from "../services/auth.js";
import { createNotebook } from "../services/notebook.js";
import { palette } from "alba";
import { colors } from "../ui/colors/index.js";
import { layouts } from "../ui/layouts/index.js";
import { components } from "../ui/components/index.js";

export default function setup(path = "") {
	let pageLayer;
	let errorRuntime = false;
	let errorNetwork = false;
	let errorAccessDenied = false;
	const errorNotFound = false;
	let errorOutOfSync = false;
	let loading = false;
	let keyphraseValid = true;
	let keyphraseRepeatValid = true;

	return {
		path,
		meta: () => ({
			title: `Setup | ${appName}`,
			description: "Setup page.",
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
								...layouts.column("start", "start", "1rem"),
								children: [
									{
										text: "Your data is encrypted with a keyphrase using end-to-end encryption. Only you can decrypt it.",
									},
									{
										text: "Store your keyphrase securely — if it's lost, you won't be able to recover your data.",
									},
									{
										text: "Don't use easy-to-guess combinations like 'password', '12345' and so on.",
									},
									{
										text: "Passwords shorter than 20 characters will become crackable 50 years from now.",
									},
								],
							},
							{
								width: "100%",
								...layouts.column("start", "start", "1rem"),
								children: [
									{
										width: "100%",
										...layouts.column("start", "start", "0.5rem"),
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
													text: "Required",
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
										...layouts.column("start", "start", "0.5rem"),
										children: [
											{
												fontWeight: 600,
												text: "Repeat keyphrase",
											},
											{
												id: "keyphrase-repeat-hint",
												config: () => ({
													display: keyphraseRepeatValid ? "none" : "block",
													fontWeight: 500,
													color: colors.foreground.danger(),
													text: "Invalid",
												}),
											},
											{
												id: "keyphrase-repeat-input",
												config: components.inputs.text({
													border: `1px solid ${colors[theme][palette.base](7)}`,
													password: true,
													maxlength: 64,
												}),
											},
										],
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
											keyphraseValid = true;
											keyphraseRepeatValid = true;
											const keyphraseValue = this.layer.widgets.get("keyphrase-input").domElement.value;
											const repeatValue = this.layer.widgets.get("keyphrase-repeat-input").domElement.value;
											if (!keyphraseValue) {
												keyphraseValid = false;
											} else if (!repeatValue || keyphraseValue != repeatValue) {
												keyphraseRepeatValid = false;
											}
											this.layer.widgets.get("keyphrase-hint").update();
											this.layer.widgets.get("keyphrase-repeat-hint").update();
											if (!keyphraseValid || !keyphraseRepeatValid) {
												return;
											}

											const salt = window.crypto.getRandomValues(new Uint8Array(32));
											loading = true;
											pageLayer.widgets.get("blocker").update();

											let hash;
											try {
												hash = await deriveKeyHash(keyphraseValue, salt);
											} catch (e) {
												console.error(e);
												errorRuntime = true;
												pageLayer.widgets.get("blocker").update();
												return;
											}

											try {
												store.key = await hashToKey(hash);
												await saveKeyToIDB(MAIN_KEY_NAME, store.key);
												const keytestEncrypted = await encrypt(store.key, window.crypto.getRandomValues(new Uint8Array(32)));
												await createNotebook(salt, keytestEncrypted);
											} catch (e) {
												dispatchFirebaseError(e, { layer: pageLayer });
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