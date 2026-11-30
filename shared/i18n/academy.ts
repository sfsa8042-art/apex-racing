/**
 * Academy lesson copy (≈45 kB gzipped) is only needed on the Academy route.
 * Importing this module registers it with the translator; it is imported by
 * app/(app)/academy/page.tsx so it is split out of every other route's bundle.
 * Regenerate the split with: node scripts/split-academy-catalog.cjs
 */
import sources from "../../messages/catalog/academy/sources.json";
import en from "../../messages/catalog/academy/en.json";
import ru from "../../messages/catalog/academy/ru.json";
import { registerCatalog } from "./translate";

export const academyCatalog = { sources, en, ru };
registerCatalog(academyCatalog);
