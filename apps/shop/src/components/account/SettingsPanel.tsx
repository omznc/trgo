import type { ProviderId } from "@lagano/providers";
import { canInstall, storeUrl, useExtensionVersion } from "@/lib/extension";
import { chooseMarket, countryName, getSelection, useSelection } from "@/lib/market";
import { Check, ChevronRight, ChevronsUpDown, ExternalLink, Plus, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { deletePreset, savePreset, usePresets } from "@/lib/presets";
import { filterMarkets, Logo, type Market } from "@/components/shell/market-sites";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LANG_INFO, LANGS, type Lang, lang, setLang } from "@/lib/lang";
import { useSidePanel } from "@/components/shell/side-panel";
import { FREE_MODEL_ID, isFreeModel, MODELS, modelLabel } from "@/lib/agent";
import { getModel, setModel } from "@/lib/openrouter-auth";
import { strings } from "@/lib/strings";
import { ta } from "@/lib/strings-account";
import { ModelPicker } from "./ModelPicker";
import { useSessions } from "@/lib/sessions";
import ClearData from "./ClearData";
import { Group, notifySettings, PanelBody, PanelHeader, PROXY_SOURCE, Section, useOpenRouterKey } from "./ui";

const ROW = "flex min-h-12 items-center justify-between gap-3.5 px-4 py-2.5 text-[15px] text-fg no-underline";
const FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";
const MODEL_ROW =
	"flex min-h-14 items-center gap-3 px-4 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-focus";

const isPreset = (m: string) => (MODELS as readonly string[]).includes(m);

function ModelList({ connected }: { connected: boolean }) {
	const { requireConnection } = useSidePanel();
	const [model, setState] = useState<string>(FREE_MODEL_ID);
	const [other, setOther] = useState(false);
	useEffect(() => {
		const saved = getModel();
		if (saved) setState(saved);
	}, []);
	const pick = (m: string) => {
		setModel(m);
		setState(m);
		notifySettings();
	};
	const needKey = () => requireConnection("openrouter", strings.needConnect.openrouter);
	const showOther = other || !isPreset(model);
	return (
		<Group>
			<div role="radiogroup" aria-label={ta.modelHeading} className="contents">
				{MODELS.map((m) => {
					const locked = !connected && !isFreeModel(m);
					return (
						<label key={m} className={`${MODEL_ROW} cursor-pointer ${locked ? "opacity-60" : ""}`}>
							<input type="radio" name="model" value={m} aria-disabled={locked} checked={model === m && !other} onChange={() => (locked ? needKey() : (setOther(false), pick(m)))} className="sr-only" />
							<span className="min-w-0 grow">
								<span className="block text-[15px]">{ta.modelName[m] ?? modelLabel(m)}</span>
								<span className="block text-[13px] text-fg-4">{locked ? ta.modelNeedKey : ta.modelDesc[m]}</span>
							</span>
							<span aria-hidden className="grid w-5 place-items-center">
								{model === m && !other && <Check size={18} strokeWidth={2.8} className="text-accent" />}
							</span>
						</label>
					);
				})}
				<label className={`${MODEL_ROW} cursor-pointer ${connected ? "" : "opacity-60"}`}>
					<input
						type="radio"
						name="model"
						value="other"
						aria-disabled={!connected}
						checked={connected && showOther}
						onChange={() => (connected ? setOther(true) : needKey())}
						className="sr-only"
					/>
					<span className="min-w-0 grow">
						<span className="block text-[15px]">{ta.modelOther}</span>
						<span className="block text-[13px] text-fg-4">{!connected ? ta.modelNeedKey : isPreset(model) ? ta.modelOtherDesc : modelLabel(model)}</span>
					</span>
					<span aria-hidden className="grid w-5 place-items-center">
						{showOther && <Check size={18} strokeWidth={2.8} className="text-accent" />}
					</span>
				</label>
			</div>
			{showOther && <ModelPicker current={model} onPick={pick} />}
		</Group>
	);
}

// One source must stay on, or the search has nowhere to look.
function toggleSite(selected: ProviderId[], key: ProviderId) {
	const next = selected.includes(key) ? selected.filter((id) => id !== key) : [...selected, key];
	if (next.length) chooseMarket(next);
}

function SiteRow({ market, checked, locked, onToggle }: { market: Market; checked: boolean; locked: boolean; onToggle: (key: ProviderId) => void }) {
	const installable = locked && canInstall();
	return (
		<label className={`${MODEL_ROW} cursor-pointer ${locked && !installable ? "opacity-60" : ""}`}>
			<input
				type="checkbox"
				checked={checked}
				disabled={locked && !installable}
				onChange={() => (locked ? window.open(storeUrl(), "_blank", "noopener") : onToggle(market.key))}
				className="sr-only"
			/>
			<Logo src={market.logo} />
			<span className="min-w-0 grow text-[15px]">{market.name}</span>
			{locked ? (
				<span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-fg-3">{installable ? strings.extensionGet : strings.extensionDesktop}</span>
			) : (
				<span aria-hidden className="grid w-5 place-items-center">
					{checked && <Check size={18} strokeWidth={2.8} className="text-accent" />}
				</span>
			)}
		</label>
	);
}

// The sites of each country. Without the extension, a site that needs it shows an install badge.
function SiteList() {
	const selected = useSelection();
	const hasExtension = useExtensionVersion() !== null;
	const [filter, setFilter] = useState("");
	const groups = filterMarkets(filter);
	return (
		<div className="flex flex-col gap-3">
			<Group>
				<input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={strings.marketsFilter} aria-label={strings.marketsFilter} className={`${ROW} ${FOCUS} w-full border-0 bg-transparent text-fg outline-none placeholder:text-fg-4`} />
			</Group>
			{groups.length === 0 && <p className="mx-4 my-0 text-[13px] text-fg-4">{strings.marketsNone}</p>}
			{groups.map((g) => (
				<div key={g.country} role="group" aria-label={countryName(g.country)} className="flex flex-col gap-1">
					<h4 className="mx-4 my-0 text-[12px] font-medium text-fg-4">{countryName(g.country)}</h4>
					<Group>
						{g.providers.map((m) => (
							<SiteRow key={m.key} market={m} checked={selected.includes(m.key)} locked={m.needsExtension && !hasExtension} onToggle={(key) => toggleSite(selected, key)} />
						))}
					</Group>
				</div>
			))}
		</div>
	);
}

// Enter saves the current choice under the typed name. Escape cancels.
function PresetNameInput({ onDone }: { onDone: () => void }) {
	const ref = useRef<HTMLInputElement>(null);
	useEffect(() => ref.current?.focus(), []);
	const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === "Escape") return onDone();
		if (event.key !== "Enter") return;
		event.preventDefault();
		const name = event.currentTarget.value.trim();
		if (!name) return;
		savePreset(name, getSelection());
		onDone();
	};
	return <input ref={ref} type="text" maxLength={40} onKeyDown={onKey} placeholder={strings.presetName} aria-label={strings.presetName} className={`${ROW} ${FOCUS} w-full border-0 bg-transparent text-fg outline-none placeholder:text-fg-4`} />;
}

function PresetList() {
	const presets = usePresets();
	const [naming, setNaming] = useState(false);
	return (
		<Group>
			{presets.map((p) => (
				<div key={p.name} className={ROW}>
					<span className="min-w-0 truncate">{p.name}</span>
					<button
						type="button"
						aria-label={`${strings.presetDelete}: ${p.name}`}
						onClick={() => deletePreset(p.name)}
						className={`${FOCUS} grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-fg-3 hover:bg-white/10 hover:text-fg`}
					>
						<X size={14} aria-hidden />
					</button>
				</div>
			))}
			{naming ? (
				<PresetNameInput onDone={() => setNaming(false)} />
			) : (
				<button type="button" onClick={() => setNaming(true)} className={`${ROW} ${FOCUS} w-full cursor-pointer justify-start border-0 bg-transparent text-left`}>
					<Plus size={16} aria-hidden />
					{strings.presetSave}
				</button>
			)}
		</Group>
	);
}

export default function SettingsPanel() {
	const { open, close, view } = useSidePanel();
	const toMarket = view?.kind === "settings" && view.section === "market";
	// "Choose sites" in the composer opens the panel at the site list.
	useEffect(() => {
		if (toMarket) document.getElementById("settings-market")?.scrollIntoView({ block: "start" });
	}, [toMarket]);
	const sessions = useSessions();
	const key = useOpenRouterKey();
	const connected = [!!key, sessions.olx, sessions.svex].filter(Boolean).length;
	const extension = useExtensionVersion();
	return (
		<div className="flex h-full min-h-0 flex-col">
			<PanelHeader title={ta.settings} onClose={close} />
			<PanelBody>
				<Section title={ta.modelHeading}>
					<ModelList connected={!!key} />
				</Section>
				<Section id="settings-market" title={ta.market} note={ta.marketDesc}>
					<SiteList />
				</Section>
				<Section title={strings.presets}>
					<PresetList />
				</Section>
				<Section title={ta.appearance} note={ta.languageDesc}>
					<Group>
						<div className={ROW}>
							<span id="lang-label">{ta.language}</span>
							<DropdownMenu>
								<DropdownMenuTrigger aria-labelledby="lang-label" className={`${FOCUS} inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-transparent text-fg-3`}>
									{LANG_INFO[lang].name}
									<ChevronsUpDown size={14} aria-hidden />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="solid min-w-44 rounded-2xl p-1.5">
									<DropdownMenuRadioGroup value={lang} onValueChange={(v) => v !== lang && setLang(v as Lang)}>
										{LANGS.map((l) => (
											<DropdownMenuRadioItem key={l} value={l} className="min-h-10 rounded-xl text-sm">
												{LANG_INFO[l].name}
											</DropdownMenuRadioItem>
										))}
									</DropdownMenuRadioGroup>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</Group>
				</Section>
				<Section title={ta.accounts}>
					<Group>
						<button type="button" onClick={() => open({ kind: "connect" })} className={`${ROW} ${FOCUS} w-full cursor-pointer border-0 bg-transparent text-left`}>
							<span>{ta.accountsRow}</span>
							<span className="inline-flex items-center gap-1.5 text-fg-3">
								{ta.connectedOf(connected)}
								<ChevronRight size={16} aria-hidden />
							</span>
						</button>
					</Group>
				</Section>
				<Section title={ta.privacy} note={ta.deleteAllNote}>
					<Group>
						<ClearData row />
					</Group>
				</Section>
				<Section title={ta.about}>
					<Group>
						<a href={PROXY_SOURCE} target="_blank" rel="noopener noreferrer" className={`${ROW} ${FOCUS}`}>
							<span>{ta.openSource}</span>
							<span className="inline-flex items-center gap-1.5 text-fg-3">
								GitHub
								<ExternalLink size={14} aria-hidden />
							</span>
						</a>
						<button type="button" onClick={() => open({ kind: "connect" })} className={`${ROW} ${FOCUS} w-full cursor-pointer border-0 bg-transparent text-left`}>
							<span>{ta.whatWeStore}</span>
							<ChevronRight size={16} aria-hidden className="text-fg-3" />
						</button>
						{extension || !canInstall() ? (
							<div className={ROW}>
								<span>{ta.extension}</span>
								<span className="text-fg-3">{extension ? ta.extensionOn(extension) : ta.extensionOff}</span>
							</div>
						) : (
							<a href={storeUrl()} target="_blank" rel="noopener noreferrer" className={`${ROW} ${FOCUS}`}>
								<span>{ta.extension}</span>
								<span className="inline-flex items-center gap-1.5 text-fg-3">
									{ta.extensionOff}
									<ExternalLink size={14} aria-hidden />
								</span>
							</a>
						)}
					</Group>
				</Section>
			</PanelBody>
		</div>
	);
}
