import { components } from "../../ui/components/index.js";

export default function modalInvalidFiles({ description, note }) {
	return {
		path: "#invalid",
		hidePrior: false,
		config: () =>
			components.modals.prompt({
				title: "Invalid",
				description,
				note,
			}),
	};
}