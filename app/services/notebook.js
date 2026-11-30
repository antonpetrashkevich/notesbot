import { store } from "xpl_kit";
import { Bytes, doc, increment, runTransaction, serverTimestamp } from "firebase/firestore";
import { encrypt, textEncoder } from "../utils/crypto.js";
import { generateTreeId } from "../utils/tree.js";

function getNotebookDocRef() {
	return doc(store.firebase.firestore, "notebooks", store.firebase.auth.currentUser.uid);
}

function createOutOfSyncError() {
	const error = new Error("Notebook is out of sync");
	error.code = "out-of-range";
	return error;
}

export async function createNotebook(salt, keytestEncrypted) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.exists()) {
			throw createOutOfSyncError();
		}
		transaction.set(notebookDocRef, {
			timestamp: serverTimestamp(),
			status: "active",
			salt: Bytes.fromUint8Array(salt),
			keytest: {
				iv: Bytes.fromUint8Array(keytestEncrypted.iv),
				data: Bytes.fromUint8Array(keytestEncrypted.data),
			},
			tree: {},
		});
	});
}

export async function swapTreeNodeOrder(cid, neighborId, delta, notebookTimestamp) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.data().timestamp.toMillis() !== notebookTimestamp) {
			throw createOutOfSyncError();
		}
		transaction.update(notebookDocRef, {
			timestamp: serverTimestamp(),
			[`tree.${cid}.order`]: increment(delta),
			[`tree.${neighborId}.order`]: increment(-delta),
		});
	});
}

export async function moveTreeNode(cid, targetFolderId, order, notebookTimestamp) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.data().timestamp.toMillis() !== notebookTimestamp) {
			throw createOutOfSyncError();
		}
		transaction.update(notebookDocRef, {
			timestamp: serverTimestamp(),
			[`tree.${cid}.parent`]: targetFolderId,
			[`tree.${cid}.order`]: order,
		});
	});
}

export async function renameTreeNode(cid, name, notebookTimestamp) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.data().timestamp.toMillis() !== notebookTimestamp) {
			throw createOutOfSyncError();
		}
		const nameEncrypted = await encrypt(store.key, textEncoder.encode(name));
		transaction.update(notebookDocRef, {
			timestamp: serverTimestamp(),
			[`tree.${cid}.name`]: {
				iv: Bytes.fromUint8Array(nameEncrypted.iv),
				data: Bytes.fromUint8Array(nameEncrypted.data),
			},
		});
	});
}

export async function deleteTreeNode(cid, notebookTimestamp) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.data().timestamp.toMillis() !== notebookTimestamp) {
			throw createOutOfSyncError();
		}
		transaction.update(notebookDocRef, {
			timestamp: serverTimestamp(),
			[`tree.${cid}.parent`]: "deleted",
		});
	});
}

export async function createTreeNode(type, parentId, order, name, notebookTimestamp) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.data().timestamp.toMillis() !== notebookTimestamp) {
			throw createOutOfSyncError();
		}
		const nameEncrypted = await encrypt(store.key, textEncoder.encode(name));
		transaction.update(notebookDocRef, {
			timestamp: serverTimestamp(),
			[`tree.${generateTreeId()}`]: {
				type,
				parent: parentId,
				order,
				name: {
					iv: Bytes.fromUint8Array(nameEncrypted.iv),
					data: Bytes.fromUint8Array(nameEncrypted.data),
				},
			},
		});
	});
}

export async function deleteNotebookAccount(notebookTimestamp) {
	const notebookDocRef = getNotebookDocRef();
	await runTransaction(store.firebase.firestore, async (transaction) => {
		const notebookDoc = await transaction.get(notebookDocRef);
		if (notebookDoc.data().timestamp.toMillis() !== notebookTimestamp) {
			throw createOutOfSyncError();
		}
		transaction.update(notebookDocRef, {
			timestamp: serverTimestamp(),
			status: "deleted",
		});
	});
}