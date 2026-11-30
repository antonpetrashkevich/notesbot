import { store } from "xpl_kit";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";

export function signInWithGoogle() {
	return signInWithPopup(store.firebase.auth, new GoogleAuthProvider());
}

export function signOutUser() {
	return signOut(store.firebase.auth);
}