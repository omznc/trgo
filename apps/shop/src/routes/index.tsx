import { PROVIDERS } from "@lagano/providers";
import { createFileRoute } from "@tanstack/react-router";
import { Chat } from "@/components/Chat";
import { stringsBs as strings } from "@/lib/strings";

const SITES = Object.values(PROVIDERS).map((p) => p.siteName);

// The server renders this in place of the client-only chat, so crawlers get text. The client swaps it for the chat on load.
function Intro() {
	return (
		<main className="flex h-dvh flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
			<h1 className="m-0 text-[clamp(32px,9vw,56px)] font-bold tracking-[-0.035em]">trgo</h1>
			<p className="m-0 max-w-[560px] text-fg-3">{strings.pageDescription}</p>
			<ul className="m-0 flex max-w-[560px] list-none flex-wrap justify-center gap-x-3 gap-y-1 p-0 text-sm text-fg-3">
				{SITES.map((s) => (
					<li key={s}>{s}</li>
				))}
			</ul>
		</main>
	);
}

export const Route = createFileRoute("/")({ component: Chat, ssr: false, pendingComponent: Intro, pendingMinMs: 0 });
