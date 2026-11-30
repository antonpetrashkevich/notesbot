import Argon2Worker from "../workers/argon2.js?worker";

export const textEncoder = new TextEncoder();
export const textDecoder = new TextDecoder();

/**
 * Imports raw key material (hash bytes) into a non-extractable AES-GCM CryptoKey (256-bit) usable for encryption and decryption.
 *
 * @param {ArrayBuffer|ArrayBufferView} hash - Raw key bytes to import (e.g., ArrayBuffer, Uint8Array, DataView).
 * @returns {Promise<CryptoKey>} A promise that resolves to a non-extractable CryptoKey configured for AES-GCM with usages ['encrypt', 'decrypt'].
 */
export async function hashToKey(hash) {
	return await crypto.subtle.importKey("raw", hash, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/**
 * Encrypts the provided data using AES-GCM with the given CryptoKey.
 *
 * @async
 * @param {CryptoKey} key - The AES-GCM CryptoKey used for encryption.
 * @param {ArrayBuffer|Uint8Array} data - The data to encrypt, as an ArrayBuffer or Uint8Array.
 * @returns {Promise<{iv: Uint8Array, data: Uint8Array}>} An object containing the randomly generated IV and the encrypted data as a Uint8Array.
 */
export async function encrypt(key, data) {
	const iv = window.crypto.getRandomValues(new Uint8Array(12));
	const encryptedData = await window.crypto.subtle.encrypt(
		{
			name: "AES-GCM",
			iv,
		},
		key,
		data,
	);
	return { iv, data: new Uint8Array(encryptedData) };
}

/**
 * Decrypts data using AES-GCM algorithm.
 *
 * @async
 * @param {CryptoKey} key - The AES-GCM decryption key.
 * @param {Uint8Array} iv - The initialization vector for AES-GCM.
 * @param {ArrayBuffer|Uint8Array} data - The encrypted data to decrypt.
 * @returns {Promise<ArrayBuffer>} The decrypted data as an ArrayBuffer.
 */
export async function decrypt(key, iv, data) {
	return await window.crypto.subtle.decrypt(
		{
			name: "AES-GCM",
			iv,
		},
		key,
		data,
	);
}

export function deriveKeyHash(password, salt) {
	return new Promise((resolve, reject) => {
		const worker = new Argon2Worker();
		worker.onmessage = (event) => {
			worker.terminate();
			if (event.data.success) {
				resolve(event.data.hash);
			} else {
				reject(new Error(event.data.error));
			}
		};
		worker.onerror = (error) => {
			worker.terminate();
			reject(error);
		};
		worker.postMessage({ password, salt });
	});
}