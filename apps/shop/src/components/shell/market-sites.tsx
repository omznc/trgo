import { countryProviders, marketCountries, PROVIDERS, type ProviderId } from "@lagano/providers";
import { countryName } from "@/lib/market";

// The site icons, in public/logos. A new provider must add one here.
const LOGOS: Record<ProviderId, string> = { olx: "/logos/olx.svg", svex: "/logos/svex.svg", kp: "/logos/kp.png", njuskalo: "/logos/njuskalo.svg", bolha: "/logos/bolha.svg", olxbg: "/logos/olxbg.png", willhaben: "/logos/willhaben.png", vintedhr: "/logos/vinted.png", vintedsi: "/logos/vinted.png", vintedat: "/logos/vinted.png", ilmotorsport: "/logos/ilmotorsport.png" };

// The sites of each country, with the logo and the names.
export const MARKETS = marketCountries(PROVIDERS).map((country) => ({
	country,
	providers: countryProviders(PROVIDERS, country).map((key) => ({ key, name: PROVIDERS[key].siteName, shortName: PROVIDERS[key].name, logo: LOGOS[key], needsExtension: "needsExtension" in PROVIDERS[key] })),
}));

export type Market = (typeof MARKETS)[number]["providers"][number];

// "Hrvatska" and "hrvatska" match "hrvat". The accents do not count.
export const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// A user can type the English country name in any app language.
const englishCountry = new Intl.DisplayNames(["en"], { type: "region" });

// A country that matches keeps all its sites. Otherwise only the sites that match stay.
export function filterMarkets(filter: string) {
	const needle = fold(filter.trim());
	if (!needle) return MARKETS;
	return MARKETS.map((g) => {
		// A country matches at the start of a word, so "vin" does not find "Herzegovina", but "bosna i" finds "Bosna i Hercegovina".
		const countryHit = [g.country, countryName(g.country), englishCountry.of(g.country) ?? ""].map(fold).some((t) => t.startsWith(needle) || t.split(/\s+/).some((word) => word.startsWith(needle)));
		return countryHit ? g : { ...g, providers: g.providers.filter((m) => fold(`${m.name} ${m.shortName}`).includes(needle)) };
	}).filter((g) => g.providers.length > 0);
}

export const Logo = ({ src, className = "" }: { src: string; className?: string }) => (
	<img src={src} alt="" width={16} height={16} className={`size-4 shrink-0 rounded-[5px] outline outline-1 -outline-offset-1 outline-white/20 ${className}`} />
);
