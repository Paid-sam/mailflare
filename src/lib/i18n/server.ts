import { cookies } from "next/headers";
import { getEnv } from "@/lib/cloudflare";
import { getForcedLocale } from "./forced-locale";
import { locales } from "./locales";
import { LOCALE_COOKIE, createTranslator, loadMessages, resolveLocale } from "./utils";
import type { Locale, Messages } from "./types";

/** Worker vars are not always copied into process.env, so check the binding too. */
function getWorkerForcedLocale(): Locale | null {
	try {
		const env = getEnv() as { FORCE_LOCALE?: string; NEXT_PUBLIC_FORCE_LOCALE?: string };
		for (const value of [env.FORCE_LOCALE, env.NEXT_PUBLIC_FORCE_LOCALE]) {
			const candidate = value?.trim();
			if (candidate && Object.hasOwn(locales, candidate)) return candidate as Locale;
		}
	} catch {
		// No env binding outside a Worker request; process.env above is enough.
	}
	return null;
}

/** Whether this installation locks the locale, including when set only on the Worker env. */
export function isLocaleLockedServer(): boolean {
	return getForcedLocale() !== null || getWorkerForcedLocale() !== null;
}

/** The locale chosen in the preference cookie, for server code that must render in it. */
export async function getRequestLocale() {
	return getForcedLocale() ?? getWorkerForcedLocale() ?? resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

/** Server-side catalog load through the static assets binding; English when the catalog cannot be read. */
export async function loadServerMessages(locale: Locale): Promise<Partial<Messages> | undefined> {
	try {
		const assets = getEnv().ASSETS;
		return await loadMessages(locale, (path) => assets.fetch(new URL(path, "https://mailflare.local")));
	} catch (error) {
		console.warn(`Falling back to English: ${error instanceof Error ? error.message : error}`);
		return undefined;
	}
}

// For server components and route handlers; client components use `useLanguage()`.
export async function getServerTranslator() {
	const locale = await getRequestLocale();
	return createTranslator(locale, await loadServerMessages(locale));
}
