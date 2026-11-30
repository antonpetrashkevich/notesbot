import { stack } from "xpl_kit";
import { signOutUser } from "../../services/auth.js";
import { components } from "../../ui/components/index.js";
import modalTheme from "./modal_theme.js";
import modalDeleteAccount from "./modal_delete_account.js";

export default function modalMenu({ notebookTimestamp, pageLayer }) {
	return {
		path: "#menu",
		hidePrior: false,
		config: () =>
			components.modals.menu({
				buttons: [
					components.buttons.menu({
						text: "Theme",
						onclick: () => stack.replace(modalTheme()),
					}),
					components.buttons.menu({
						priority: "danger",
						text: "Delete account",
						onclick: () => stack.replace(modalDeleteAccount({ notebookTimestamp, pageLayer })),
					}),
					components.buttons.menu({
						priority: "danger",
						text: "Log out",
						onclick: () => signOutUser(),
					}),
				],
			}),
	};
}