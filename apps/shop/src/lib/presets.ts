import { countryProviders, marketCountries, parseSelection, PROVIDERS, type ProviderId, type Table } from "@lagano/providers";
import { useEffect, useSyncExternalStore } from "react";

export type Preset = { name: string; ids: ProviderId[] };

// The saved presets: a JSON list of names with provider ids.
const KEY = "trgo-presets";

// The server and the first render have no presets. Browser storage is read after mount.
let list: Preset[] = [];
let loaded = false;
const listeners = new Set<() => void>();

// Drops a preset with no name or no known id. The ids keep the order of the provider table.
function parse(raw: unknown): Preset[] {
	if (!Array.isArray(raw)) return [];
	const out: Preset[] = [];
	for (const item of raw as { name?: unknown; ids?: unknown }[]) {
		const name = typeof item?.name === "string" ? item.name.trim() : "";
		const ids = parseSelection(PROVIDERS, item?.ids);
		if (name && ids) out.push({ name, ids });
	}
	return out;
}

function load() {
	if (loaded) return;
	loaded = true;
	try {
		list = parse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
	} catch {}
	for (const l of listeners) l();
}

function write(next: Preset[]) {
	load();
	list = next;
	try {
		localStorage.setItem(KEY, JSON.stringify(next));
	} catch {}
	for (const l of listeners) l();
}

export const getPresets = () => list;
export function usePresets() {
	useEffect(load, []);
	return useSyncExternalStore(
		(l) => (listeners.add(l), () => void listeners.delete(l)),
		getPresets,
		getPresets,
	);
}

// The same name replaces the old preset and keeps its place.
export function savePreset(name: string, ids: readonly ProviderId[]) {
	load();
	const clean = name.trim();
	const known = parseSelection(PROVIDERS, ids);
	if (!clean || !known) return;
	const next = { name: clean, ids: known };
	write(list.some((p) => p.name === clean) ? list.map((p) => (p.name === clean ? next : p)) : [...list, next]);
}

export function deletePreset(name: string) {
	load();
	write(list.filter((p) => p.name !== name));
}

// The same ids in any order.
export const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id) => b.includes(id));

// One preset for each country of the table. A country with manual-market sites only has none: the user adds those sites by hand.
export function countryPresets(table: Table): { country: string; ids: string[] }[] {
	return marketCountries(table)
		.map((country) => ({ country, ids: countryProviders(table, country) }))
		.filter((p) => p.ids.some((id) => !table[id]?.manualMarket));
}
