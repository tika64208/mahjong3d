import { dictionaries, type TranslationKey } from "./dictionaries";
import { DEFAULT_LANGUAGE, isLanguage, supportedLanguages, type Language } from "./types";

export { DEFAULT_LANGUAGE, isLanguage, supportedLanguages };
export type { Language, TranslationKey };

type Vars = Record<string, string | number | undefined>;

export function translate(language: Language, key: TranslationKey, vars: Vars = {}): string {
  const template = dictionaries[language][key] ?? dictionaries[DEFAULT_LANGUAGE][key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => `${vars[name] ?? ""}`);
}

export function createTranslator(language: Language) {
  return (key: TranslationKey, vars?: Vars) => translate(language, key, vars);
}
