import { stack, store } from "xpl_kit";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { wipeCache } from "../utils/idb.js";
import { decryptNotebookTree } from "../utils/tree.js";
import { dispatchFirebaseError } from "../utils/errors.js";
import { resolveCurrentPath } from "./navigation.js";
import loginLayer from "../layers/login.js";
import setupLayer from "../layers/setup.js";
import keyphraseLayer from "../layers/keyphrase.js";
import notebookDeletedLayer from "../layers/notebook_deleted.js";

export function startAuthSession() {
	onAuthStateChanged(store.firebase.auth, async (user) => {
		if (user) {
			startListenNotebook();
		} else {
			if (store.authInitialized) {
				await wipeCache();
				window.location.reload();
			} else {
				stack.replace(loginLayer("/"));
			}
		}
		store.authInitialized = true;
	});
}

export function startListenNotebook() {
	onSnapshot(
		doc(store.firebase.firestore, "notebooks", store.firebase.auth.currentUser.uid),
		async (documentSnapshot) => {
			if (documentSnapshot.exists()) {
				store.notebook = documentSnapshot.data();
				if (store.notebook.status === "deleted") {
					if (store.notebookInitialized) {
						await wipeCache();
						window.location.reload();
					} else {
						stack.replace(notebookDeletedLayer("/"));
					}
				} else if (!store.key) {
					stack.replace(keyphraseLayer("/"));
				} else if (store.notebook.status === "active" && store.key) {
					try {
						store.tree = await decryptNotebookTree(store.notebook.tree, store.key);
						stack.updateAll({
							type: "tree",
						});
						if (!store.notebookInitialized) {
							resolveCurrentPath();
							store.notebookInitialized = true;
						}
					} catch (e) {
						await wipeCache();
						window.location.reload();
					}
				}
			} else {
				if (store.notebookInitialized) {
					await wipeCache();
					window.location.reload();
				} else {
					stack.replace(setupLayer("/"));
				}
			}
		},
		(e) => {
			dispatchFirebaseError(e, { detectOutOfSync: false });
		},
	);
}