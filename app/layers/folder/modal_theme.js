import { theme } from "xpl_kit";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { styles } from "../../ui/styles/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";

export default function modalTheme() {
	return {
		path: "#theme",
		hidePrior: false,
		config: () =>
			components.modalCloseBackground({
				...styles.modalCloseBackground(),
				child: {
					...styles.modal(),
					...layouts.column("start", "start", "1rem"),
					children: [
						{
							fontWeight: 600,
							text: "Theme",
						},
						{
							id: "theme-system",
							config: components.inputs.toggle({
								value: window.localStorage.getItem("theme") === "auto",
								iconFalse: components.glyphs.icon({
									fontSize: "1.25rem",
									color: colors.foreground.secondary(),
									ligature: "radio_button_unchecked",
								}),
								iconTrue: components.glyphs.icon({
									fontSize: "1.25rem",
									color: colors[theme][palette.primary](9),
									ligature: "radio_button_checked",
								}),
								text: "System",
								onclick: function () {
									window.document.dispatchEvent(
										new CustomEvent("switch-theme", {
											detail: {
												theme: "auto",
											},
										}),
									);
								},
							}),
						},
						{
							id: "theme-light",
							config: components.inputs.toggle({
								value: window.localStorage.getItem("theme") === "light",
								iconFalse: components.glyphs.icon({
									fontSize: "1.25rem",
									color: colors.foreground.secondary(),
									ligature: "radio_button_unchecked",
								}),
								iconTrue: components.glyphs.icon({
									fontSize: "1.25rem",
									color: colors[theme][palette.primary](9),
									ligature: "radio_button_checked",
								}),
								text: "Light",
								onclick: function () {
									window.document.dispatchEvent(
										new CustomEvent("switch-theme", {
											detail: {
												theme: "light",
											},
										}),
									);
								},
							}),
						},
						{
							id: "theme-dark",
							config: components.inputs.toggle({
								value: window.localStorage.getItem("theme") === "dark",
								iconFalse: components.glyphs.icon({
									fontSize: "1.25rem",
									color: colors.foreground.secondary(),
									ligature: "radio_button_unchecked",
								}),
								iconTrue: components.glyphs.icon({
									fontSize: "1.25rem",
									color: colors[theme][palette.primary](9),
									ligature: "radio_button_checked",
								}),
								text: "Dark",
								onclick: function () {
									window.document.dispatchEvent(
										new CustomEvent("switch-theme", {
											detail: {
												theme: "dark",
											},
										}),
									);
								},
							}),
						},
					],
				},
			}),
	};
}