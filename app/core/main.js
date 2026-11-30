import { theme, stack, store, updateMetaTags, updateBodyStyle, startApp, startViewportSizeController, startThemeController } from "xpl_kit";
import { FIREBASE_CONFIG } from "./config.js";
import { palette } from "alba";
import { colors } from "../ui/colors/index.js";
import initLayer from "../layers/init.js";

store.initialized = false;
store.authInitialized = false;
store.notebookInitialized = false;
store.firebase = {
	config: FIREBASE_CONFIG,
};
store.notebook = null;
store.key = null;
store.tree = null;
store.uploads = {};
store.downloads = {};

export async function init() {
	startApp("XPL");
	palette.base = "mauve";
	startViewportSizeController();
	startThemeController(function () {
		updateMetaTags({
			"theme-color": colors[theme][palette.base](1),
		});
		updateBodyStyle({
			backgroundColor: colors.background.base(),
			color: colors.foreground.primary(),
		});
	});
	updateMetaTags({
		"theme-color": colors[theme][palette.base](1),
	});
	updateBodyStyle({
		fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
		backgroundColor: colors.background.base(),
		color: colors.foreground.primary(),
	});

	stack.push(initLayer());
}