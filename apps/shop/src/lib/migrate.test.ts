import { expect, test } from "bun:test";
import { mergeStorage, migratable, parsePayload } from "./migrate";

const chat = { id: "a", title: "t", createdAt: 1, updatedAt: 2, messages: [] };

test("only the app keys migrate, never PostHog ids", () => {
	expect(["lagano.openrouter.key", "lagano.session.olx", "trgo-lang", "trgo-market"].every(migratable)).toBe(true);
	expect(["ph_phc_x_posthog", "other", "trgo-lang2"].some(migratable)).toBe(false);
});

test("payload keeps allowed string keys and valid chats", () => {
	const p = parsePayload({
		storage: { "lagano.model": "m", "ph_x": "1", "trgo-lang": 5 },
		chats: [chat, { id: 1, createdAt: 1, updatedAt: 2, messages: [] }, { id: "b", createdAt: "1", updatedAt: 2, messages: [] }, null],
	});
	expect(p?.storage).toEqual({ "lagano.model": "m" });
	expect(p?.chats.map((c) => c.id)).toEqual(["a"]);
});

test("payload with a wrong shape is refused", () => {
	for (const bad of [null, "x", [], {}, { storage: [], chats: [] }, { storage: {}, chats: {} }]) expect(parsePayload(bad)).toBeNull();
});

test("merge never overwrites an existing key", () => {
	const have = new Set(["lagano.model"]);
	expect(mergeStorage({ "lagano.model": "old", "trgo-lang": "bs" }, (k) => have.has(k))).toEqual({ "trgo-lang": "bs" });
});
