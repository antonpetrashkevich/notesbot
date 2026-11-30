import { stack, utils } from "xpl_kit";
import { treeNodeExists } from "../utils/tree.js";
import folderLayer from "../layers/folder/folder.js";
import noteLayer from "../layers/note/note.js";

export function resolveCurrentPath() {
	const { segments } = utils.currentPath();
	if (segments.length === 2 && segments[0] === "folder" && treeNodeExists(segments[1])) {
		stack.replace(folderLayer("", segments[1]));
	} else if (segments.length === 2 && segments[0] === "note" && treeNodeExists(segments[1])) {
		stack.replace(noteLayer("", segments[1]));
	} else {
		stack.replace({ path: "/", ...folderLayer("", "root") });
	}
}