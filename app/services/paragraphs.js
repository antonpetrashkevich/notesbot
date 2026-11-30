import { store } from "xpl_kit";
import { addDoc, arrayRemove, arrayUnion, Bytes, collection, deleteDoc, deleteField, doc, onSnapshot, orderBy, query, updateDoc, where } from "firebase/firestore";
import { decrypt, encrypt, textDecoder, textEncoder } from "../utils/crypto.js";

function getParagraphsCollectionRef() {
	return collection(store.firebase.firestore, "notebooks", store.firebase.auth.currentUser.uid, "paragraphs");
}

function getParagraphDocRef(paragraphId) {
	return doc(store.firebase.firestore, "notebooks", store.firebase.auth.currentUser.uid, "paragraphs", paragraphId);
}

export function listenNoteParagraphs(noteId, onData, onError) {
	return onSnapshot(
		query(getParagraphsCollectionRef(), where("notes", "array-contains", noteId), orderBy("timestamp", "desc")),
		async (querySnapshot) => {
			const list = [];
			for (const docSnap of querySnapshot.docs) {
				const docData = docSnap.data();
				list.push({
					id: docSnap.id,
					timestamp: docData.timestamp,
					notes: docData.notes,
					color: docData.color,
					text: textDecoder.decode(await decrypt(store.key, docData.text.iv.toUint8Array(), docData.text.data.toUint8Array())),
					files: docData.files
						? await Promise.all(
								docData.files.map(async (f) => ({
									id: f.id,
									size: f.size,
									type: f.type,
									lastModified: f.lastModified,
									name: textDecoder.decode(await decrypt(store.key, f.name.iv.toUint8Array(), f.name.data.toUint8Array())),
									iv: f.iv.toUint8Array(),
								})),
							)
						: undefined,
				});
			}
			onData(list);
		},
		onError,
	);
}

export async function addParagraph(noteId, text, files) {
	const textEncrypted = await encrypt(store.key, textEncoder.encode(text));
	const payload = {
		timestamp: Math.floor(Date.now() / 1000),
		notes: [noteId],
		text: {
			iv: Bytes.fromUint8Array(textEncrypted.iv),
			data: Bytes.fromUint8Array(textEncrypted.data),
		},
	};
	if (files) {
		payload.files = files;
	}
	return addDoc(getParagraphsCollectionRef(), payload);
}

export function updateParagraphColor(paragraphId, color) {
	return updateDoc(getParagraphDocRef(paragraphId), {
		color: color || deleteField(),
	});
}

export async function updateParagraphText(paragraphId, text) {
	const textEncrypted = await encrypt(store.key, textEncoder.encode(text));
	return updateDoc(getParagraphDocRef(paragraphId), {
		text: {
			iv: Bytes.fromUint8Array(textEncrypted.iv),
			data: Bytes.fromUint8Array(textEncrypted.data),
		},
	});
}

export function linkParagraphToNote(paragraphId, targetNoteId) {
	return updateDoc(getParagraphDocRef(paragraphId), {
		notes: arrayUnion(targetNoteId),
	});
}

export function deleteParagraphFromNote(paragraph, noteId) {
	if (paragraph.notes.length > 1) {
		return updateDoc(getParagraphDocRef(paragraph.id), {
			notes: arrayRemove(noteId),
		});
	}
	return deleteDoc(getParagraphDocRef(paragraph.id));
}