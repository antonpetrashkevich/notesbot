export default function imageViewer(file) {
	const url = URL.createObjectURL(file);

	return {
		path: "#image",
		onPop: function () {
			URL.revokeObjectURL(url);
		},
		config: {
			tag: "img",
			width: "100%",
			height: "100%",
			objectFit: "contain",
			objectPosition: "center",
			src: url,
		},
	};
}