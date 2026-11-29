import { clearHistory, importChats, readChats, type StoredChat } from "./chat-history";

// The shop moved from the old origin to the new one. The browser data moves with a popup and postMessage.
export const OLD = "https://trgo.omarzunic.com";
export const NEW = "https://trgo.dev";

const DATA = "trgo-migrate:data";
const DONE = "trgo-migrate:done";
const EXACT = ["trgo-lang", "trgo-market"];

// "ph_*" keys are PostHog ids. They never match.
export const migratable = (key: string) => key.startsWith("lagano.") || EXACT.includes(key);

export type Payload = { storage: Record<string, string>; chats: StoredChat[] };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function isChat(c: unknown): c is StoredChat {
	return isRecord(c) && typeof c.id === "string" && typeof c.createdAt === "number" && typeof c.updatedAt === "number" && Array.isArray(c.messages);
}

// Trust boundary: the data comes from another window. Keeps only the allowed keys and the valid chats.
export function parsePayload(raw: unknown): Payload | null {
	if (!isRecord(raw) || !isRecord(raw.storage) || !Array.isArray(raw.chats)) return null;
	const storage: Record<string, string> = {};
	for (const [key, value] of Object.entries(raw.storage)) if (migratable(key) && typeof value === "string") storage[key] = value;
	return { storage, chats: raw.chats.filter(isChat).map((c) => ({ ...c, title: typeof c.title === "string" ? c.title : "" })) };
}

// Drops the keys that the new origin already has: an existing key is never overwritten.
export const mergeStorage = (storage: Record<string, string>, hasKey: (key: string) => boolean) =>
	Object.fromEntries(Object.entries(storage).filter(([key]) => !hasKey(key)));

const hasMessage = (e: MessageEvent, type: string) => isRecord(e.data) && e.data.type === type;

const localKeys = () => Object.keys(localStorage).filter(migratable);

// The old origin has nothing to move when it holds no key and no chat.
export async function hasOldData(): Promise<boolean> {
	if (localKeys().length > 0) return true;
	try {
		return (await readChats()).length > 0;
	} catch {
		return false;
	}
}

// Popup on the old origin: send the data to the opener, then clear it after the opener says "done".
export async function runExport() {
	const opener = window.opener as Window | null;
	if (!opener) return;
	const keys = localKeys();
	const storage = Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k) ?? ""]));
	const chats = await readChats().catch(() => []);
	window.addEventListener("message", async (e) => {
		if (e.origin !== NEW || e.source !== opener || !hasMessage(e, DONE)) return;
		for (const key of keys) localStorage.removeItem(key);
		await clearHistory();
		window.close();
	});
	opener.postMessage({ type: DATA, data: { storage, chats } }, NEW);
}

async function applyPayload(raw: unknown) {
	const payload = parsePayload(raw);
	if (!payload) throw new Error("bad payload");
	const storage = mergeStorage(payload.storage, (k) => localStorage.getItem(k) !== null);
	for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
	// importChats waits for initHistory and skips the ids that exist.
	await importChats(payload.chats);
}

// Opener on the new origin. Call it from a click: the popup needs a user gesture.
// Returns false when the browser blocks the popup. onEnd gets true when the data is saved.
export function openImport(onEnd: (ok: boolean) => void): boolean {
	const popup = window.open(`${OLD}/#export`, "trgo-export", "popup,width=420,height=320");
	if (!popup) return false;
	let used = false;
	const onMessage = async (e: MessageEvent) => {
		if (used || e.origin !== OLD || e.source !== popup || !hasMessage(e, DATA)) return;
		used = true;
		window.removeEventListener("message", onMessage);
		try {
			await applyPayload((e.data as { data?: unknown }).data);
			popup.postMessage({ type: DONE }, OLD);
			onEnd(true);
		} catch {
			onEnd(false);
		}
	};
	window.addEventListener("message", onMessage);
	return true;
}

// Runs before the app mounts. Returns true when this page is the old origin and the app must not boot.
export function gateOldOrigin(): boolean {
	if (typeof window === "undefined" || location.origin !== OLD) return false;
	if (location.hash === "#export" && window.opener) void runExport();
	else void redirectFromOld();
	return true;
}

async function redirectFromOld() {
	const target = (await hasOldData()) ? `${NEW}/?import` : `${NEW}${location.pathname}${location.search}`;
	location.replace(target);
}
