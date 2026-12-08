import { beforeEach, expect, test } from "bun:test";

const store = new Map<string, string>();

beforeEach(() => {
	store.clear();
	(globalThis as Record<string, unknown>).localStorage = {
		getItem: (k: string) => store.get(k) ?? null,
		setItem: (k: string, v: string) => void store.set(k, v),
	};
});

// A fresh module for each test, because the presets are module state.
const fresh = (tag: string) => import(`./presets.ts?${tag}`) as Promise<typeof import("./presets")>;
const saved = () => JSON.parse(store.get("trgo-presets") ?? "null");

test("a saved list drops unknown ids, empty ids and empty names", async () => {
	store.set(
		"trgo-presets",
		JSON.stringify([
			{ name: "Mix", ids: ["svex", "nope", "olx"] },
			{ name: "Empty", ids: ["nope"] },
			{ name: "  ", ids: ["olx"] },
			{ ids: ["olx"] },
			"junk",
		]),
	);
	const p = await fresh("read");
	p.savePreset("Extra", ["kp"]);
	expect(p.getPresets()).toEqual([
		{ name: "Mix", ids: ["olx", "svex"] },
		{ name: "Extra", ids: ["kp"] },
	]);
});

test("broken storage gives no presets", async () => {
	store.set("trgo-presets", "{not json");
	const p = await fresh("broken");
	p.savePreset("A", ["olx"]);
	expect(p.getPresets()).toEqual([{ name: "A", ids: ["olx"] }]);
});

test("the same name replaces a preset and keeps its place", async () => {
	const p = await fresh("replace");
	p.savePreset("A", ["olx"]);
	p.savePreset("B", ["svex"]);
	p.savePreset(" A ", ["kp"]);
	expect(saved()).toEqual([
		{ name: "A", ids: ["kp"] },
		{ name: "B", ids: ["svex"] },
	]);
});

test("a preset with no name or no known id is not saved", async () => {
	const p = await fresh("invalid");
	p.savePreset("", ["olx"]);
	p.savePreset("A", []);
	p.savePreset("B", ["nope" as never]);
	expect(p.getPresets()).toEqual([]);
});

test("delete removes one preset by name", async () => {
	const p = await fresh("delete");
	p.savePreset("A", ["olx"]);
	p.savePreset("B", ["svex"]);
	p.deletePreset("A");
	expect(saved()).toEqual([{ name: "B", ids: ["svex"] }]);
	p.deletePreset("none");
	expect(p.getPresets()).toHaveLength(1);
});

test("country presets skip a country with manual-market sites only", async () => {
	const { countryPresets, sameSet } = await fresh("country");
	const row = (country: string, manualMarket = false) => ({ country, manualMarket, capabilities: { search: true } }) as never;
	const table = { a: row("BA"), b: row("BA"), c: row("DE", true) };
	expect(countryPresets(table)).toEqual([{ country: "BA", ids: ["a", "b"] }]);
	expect(sameSet(["a", "b"], ["b", "a"])).toBe(true);
	expect(sameSet(["a"], ["a", "b"])).toBe(false);
});
