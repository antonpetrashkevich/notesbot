import { layouts } from "../../ui/layouts/index.js";

export default function videoPlayer(file) {
	const url = URL.createObjectURL(file);

	return {
		path: "#video",
		onPop: function () {
			URL.revokeObjectURL(url);
		},
		config: {
			width: "100%",
			height: "100%",
			...layouts.row("center", "center"),
			children: [
				{
					tag: "video",
					width: "100%",
					height: "100%",
					objectFit: "contain",
					objectPosition: "center",
					controls: true,
					src: url,
				},
			],
		},
	};
}