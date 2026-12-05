import { locales, type Locale } from "./locales";

function readLocale(value: string | undefined): Locale | null {
	const candidate = value?.trim();
	return candidate && Object.hasOwn(locales, candidate) ? candidate as Locale : null;
}

function readEnv(name: "FORCE_LOCALE" | "NEXT_PUBLIC_FORCE_LOCALE"): string | undefined {
	return typeof process === "undefined" ? undefined : process.env[name];
}

/** Isomorphic: a supported FORCE_LOCALE / NEXT_PUBLIC_FORCE_LOCALE locks the whole installation. */
export function getForcedLocale(): Locale | null {
	return readLocale(readEnv("FORCE_LOCALE")) ?? readLocale(readEnv("NEXT_PUBLIC_FORCE_LOCALE"));
}

export function isLocaleLocked(): boolean {
	return getForcedLocale() !== null;
}
