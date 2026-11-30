import { stack, theme } from "xpl_kit";
import { PARAGRAPH_COLORS } from "../../core/config.js";
import { dispatchFirebaseError } from "../../utils/errors.js";
import { updateParagraphColor } from "../../services/paragraphs.js";
import { palette } from "alba";
import { colors } from "../../ui/colors/index.js";
import { styles } from "../../ui/styles/index.js";
import { layouts } from "../../ui/layouts/index.js";
import { components } from "../../ui/components/index.js";

export default function modalParagraphColor({ paragraphId, pageLayer }) {
	return {
		path: "#color",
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
							text: "Color",
						},
						{
							...layouts.grid(),
							width: "100%",
							alignSelf: "center",
							gridTemplateColumns: "repeat(auto-fill, 3rem)",
							justifyContent: "center",
							gap: "1rem",
							children: PARAGRAPH_COLORS.map((color) =>
								components.button({
									padding: "0.25rem",
									borderRadius: "2rem",
									backgroundColor: color === undefined ? colors.background.base() : colors[theme][color](4),
									backgroundHoverColor: color === undefined ? colors[theme][palette.base](2) : colors[theme][color](5),
									child: components.glyphs.icon({
										fontSize: "2.5rem",
										color: color === undefined ? colors[theme][palette.base](11) : colors[theme][color](11),
										ligature: "circle",
									}),
									onclick: function () {
										stack.pop();
										try {
											updateParagraphColor(paragraphId, color).catch((e) => dispatchFirebaseError(e, { layer: pageLayer }));
										} catch (e) {
											dispatchFirebaseError(e, { layer: pageLayer });
										}
									},
								}),
							),
						},
					],
				},
			}),
	};
}