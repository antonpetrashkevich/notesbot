import { stack, store } from "xpl_kit";
import { Bytes } from "firebase/firestore";
import { getBytes, ref, uploadBytesResumable } from "firebase/storage";
import { decrypt, encrypt, textEncoder } from "../utils/crypto.js";

export async function uploadNoteFiles(noteId, filesAttached) {
	store.uploads[noteId] = filesAttached.map((file) => ({
		id: crypto.randomUUID(),
		file,
		completed: 0,
	}));
	stack.updateAll({
		type: "upload",
		noteId,
	});

	try {
		await Promise.all(
			store.uploads[noteId].map(async (fu) => {
				const fileEncrypted = await encrypt(store.key, await fu.file.arrayBuffer());
				return new Promise((resolve, reject) => {
					fu.iv = fileEncrypted.iv;
					const uploadTask = uploadBytesResumable(ref(store.firebase.storage, `users/${store.firebase.auth.currentUser.uid}/files/${fu.id}.encrypted`), fileEncrypted.data, {
						cacheControl: "private, max-age=31536000, immutable",
					});
					uploadTask.on(
						"state_changed",
						(snapshot) => {
							fu.completed = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
							stack.updateAll({
								type: "upload",
								noteId,
							});
						},
						(error) => {
							reject(error);
						},
						() => {
							resolve();
						},
					);
				});
			}),
		);

		const files = [];
		for (const fu of store.uploads[noteId]) {
			const fileNameEncrypted = await encrypt(store.key, textEncoder.encode(fu.file.name));
			files.push({
				id: fu.id,
				size: fu.file.size,
				type: fu.file.type,
				lastModified: fu.file.lastModified,
				name: {
					iv: Bytes.fromUint8Array(fileNameEncrypted.iv),
					data: Bytes.fromUint8Array(fileNameEncrypted.data),
				},
				iv: Bytes.fromUint8Array(fu.iv),
			});
		}
		return files;
	} finally {
		store.uploads[noteId] = undefined;
		stack.updateAll({
			type: "upload",
			noteId,
		});
	}
}

export async function downloadNoteFile(fileMeta) {
	store.downloads[fileMeta.id] = {
		status: "downloading",
	};
	stack.updateAll({
		type: "download",
		fileId: fileMeta.id,
	});

	try {
		const fileEncrypted = await getBytes(ref(store.firebase.storage, `users/${store.firebase.auth.currentUser.uid}/files/${fileMeta.id}.encrypted`));
		const fileDecrypted = await decrypt(store.key, fileMeta.iv, fileEncrypted);
		store.downloads[fileMeta.id] = {
			status: "ready",
			file: new File([fileDecrypted], fileMeta.name, {
				type: fileMeta.type,
				lastModified: fileMeta.lastModified,
			}),
		};
	} catch (e) {
		console.error(e);
		store.downloads[fileMeta.id] = undefined;
	} finally {
		stack.updateAll({
			type: "download",
			fileId: fileMeta.id,
		});
	}
}