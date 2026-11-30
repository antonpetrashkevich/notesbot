import { store } from "xpl_kit";
import { decrypt, textDecoder } from "./crypto.js";
import { randomString } from "./random.js";

export function treeNodeExists(nodeId) {
	let deleted = false;
	while (nodeId !== "root") {
		if (!store.tree[nodeId] || store.tree[nodeId].parent === "deleted") {
			deleted = true;
			break;
		}
		nodeId = store.tree[nodeId].parent;
	}
	return !deleted;
}

export function generateTreeId() {
	while (true) {
		const id = randomString(8);
		if (!Object.prototype.hasOwnProperty.call(store.tree, id)) {
			return id;
		}
	}
}

export function getChildIds(parentId, predicate = () => true) {
	return Object.keys(store.tree)
		.filter((id) => store.tree[id].parent === parentId && predicate(id))
		.sort((id1, id2) => store.tree[id1].order - store.tree[id2].order);
}

export async function decryptNotebookTree(rawTree, key) {
	const decryptedTree = {};
	for (const id in rawTree) {
		decryptedTree[id] = {
			type: rawTree[id].type,
			parent: rawTree[id].parent,
			order: rawTree[id].order,
			name: textDecoder.decode(await decrypt(key, rawTree[id].name.iv.toUint8Array(), rawTree[id].name.data.toUint8Array())),
		};
	}
	return decryptedTree;
}