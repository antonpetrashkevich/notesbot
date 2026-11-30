import { store } from "xpl_kit";
import { initializeApp as initializeFirebase } from "firebase/app";
import { getAuth } from "firebase/auth";
import { CACHE_SIZE_UNLIMITED, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getStorage } from "firebase/storage";

export function initFirebase() {
	store.firebase.app = initializeFirebase(store.firebase.config);
	store.firebase.auth = getAuth(store.firebase.app);
	store.firebase.firestore = initializeFirestore(store.firebase.app, {
		localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
		cacheSize: CACHE_SIZE_UNLIMITED,
	});
	store.firebase.storage = getStorage(store.firebase.app);
}