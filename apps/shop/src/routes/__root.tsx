import { PostHogProvider } from "@posthog/react";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { MigratePrompt } from "@/components/shell/MigratePrompt";
import { gateOldOrigin } from "@/lib/migrate";
import { SidePanelProvider } from "@/components/shell/side-panel";
import { ANALYTICS_OPTIONS, analyticsOn, analyticsToken } from "@/lib/analytics";
import { stringsBs as strings } from "@/lib/strings";
import appCss from "../styles.css?url";

// The old origin only hands its data to the new origin. It runs before the app mounts and never boots PostHog.
const oldOrigin = gateOldOrigin();

function PostHogApp({ children }: { children: React.ReactNode }) {
	if (!analyticsOn || !analyticsToken) return children;
	return (
		<PostHogProvider apiKey={analyticsToken} options={ANALYTICS_OPTIONS}>
			{children}
		</PostHogProvider>
	);
}

const SITE = "https://trgo.dev/";

const jsonLd = {
	"@context": "https://schema.org",
	"@type": "WebApplication",
	name: "trgo",
	url: SITE,
	description: strings.pageDescription,
	applicationCategory: "ShoppingApplication",
	operatingSystem: "Web",
	inLanguage: ["bs", "hr", "sr", "sl", "de", "bg", "en"],
	offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
};

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			// resizes-content keeps the composer above the phone keyboard.
			{ name: "viewport", content: "width=device-width, initial-scale=1, interactive-widget=resizes-content" },
			{ name: "color-scheme", content: "dark" },
			{ name: "theme-color", content: "#0E1020" },
			{ title: strings.pageTitle },
			{ name: "description", content: strings.pageDescription },
			{ property: "og:type", content: "website" },
			{ property: "og:url", content: SITE },
			{ property: "og:title", content: strings.pageTitle },
			{ property: "og:description", content: strings.pageDescription },
			{ property: "og:image", content: `${SITE}og.png` },
			{ name: "twitter:card", content: "summary_large_image" },
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
			{ rel: "canonical", href: SITE },
		],
		scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
	}),
	component: () => (
		<html lang="bs">
			<head>
				<HeadContent />
			</head>
			<body>
				{oldOrigin ? (
					<p>{strings.migrateWait}</p>
				) : (
					<PostHogApp>
						<SidePanelProvider>
							<Outlet />
							<MigratePrompt />
						</SidePanelProvider>
					</PostHogApp>
				)}
				<Scripts />
			</body>
		</html>
	),
});
