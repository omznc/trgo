import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "trgo",
		compatibilityDate: "2026-09-15",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "@tanstack/react-start/server-entry",
		// The old domain stays so its page can hand the browser data to trgo.dev, then redirect.
		domains: ["trgo.dev", "trgo.omarzunic.com"],
	},
});
