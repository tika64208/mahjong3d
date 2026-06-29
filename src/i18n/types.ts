export const supportedLanguages = ["en", "zh"] as const;

export type Language = (typeof supportedLanguages)[number];

export const DEFAULT_LANGUAGE: Language = "en";

export function isLanguage(value: string | null | undefined): value is Language {
  return supportedLanguages.includes(value as Language);
}
