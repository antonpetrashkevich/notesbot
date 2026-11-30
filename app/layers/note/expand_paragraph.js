import DOMPurify from "dompurify";
import { marked } from "marked";
import { layouts } from "../../ui/layouts/index.js";

export default function expandParagraph({ paragraph, backgroundColor, textColor }) {
	return {
		path: "#expanded",
		config: () => ({
			...layouts.base("start", "center"),
			backgroundColor,
			color: textColor,
			children: [
				{
					width: "min(640px, 100%)",
					padding: "0.5rem",
					children: [
						{
							html: DOMPurify.sanitize(`<div>${marked.parse(paragraph.text)}</div>`),
						},
					],
				},
			],
		}),
	};
}