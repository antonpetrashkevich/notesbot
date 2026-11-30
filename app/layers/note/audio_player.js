import { layouts } from "../../ui/layouts/index.js";

export default function audioPlayer(file) {
	const url = URL.createObjectURL(file);

	return {
		path: "#audio",
		onPop: function () {
			URL.revokeObjectURL(url);
		},
		config: {
			width: "100%",
			height: "100%",
			...layouts.row("center", "center"),
			children: [
				{
					tag: "audio",
					width: "100%",
					controls: true,
					src: url,
				},
			],
		},
	};
}