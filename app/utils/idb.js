import { IDB_KEYS_STORE, IDB_NAME, IDB_VERSION } from "../core/config.js";

export function openIDB() {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(IDB_NAME, IDB_VERSION);
		request.onupgradeneeded = (event) => {
			const db = event.target.result;
			if (!db.objectStoreNames.contains(IDB_KEYS_STORE)) {
				db.createObjectStore(IDB_KEYS_STORE);
			}
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

export async function loadKeyFromIDB(name) {
	const db = await openIDB();
	return await new Promise((resolve, reject) => {
		const tx = db.transaction(IDB_KEYS_STORE, "readonly");
		const objectStore = tx.objectStore(IDB_KEYS_STORE);
		const req = objectStore.get(name);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

export async function saveKeyToIDB(name, data) {
	const db = await openIDB();
	return await new Promise((resolve, reject) => {
		const tx = db.transaction(IDB_KEYS_STORE, "readwrite");
		const objectStore = tx.objectStore(IDB_KEYS_STORE);
		const req = objectStore.put(data, name);
		req.onsuccess = () => resolve(true);
		req.onerror = () => reject(req.error);
	});
}

export async function removeAllKeysFromIDB() {
	const db = await openIDB();
	return await new Promise((resolve, reject) => {
		const tx = db.transaction(IDB_KEYS_STORE, "readwrite");
		const objectStore = tx.objectStore(IDB_KEYS_STORE);
		const req = objectStore.clear();
		req.onsuccess = () => resolve(true);
		req.onerror = () => reject(req.error);
	});
}

export async function wipeCache() {
	await removeAllKeysFromIDB();
}