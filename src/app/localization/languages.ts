/** To add a language, add it here and create public/i18n/<code>.json with the same keys as en.json. */
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
] as const;

export const FALLBACK_LANGUAGE = 'en';

export function preferredLanguage(deviceLanguages: readonly string[]): string {
  const codes: readonly string[] = LANGUAGES.map((language) => language.code);
  return (
    deviceLanguages
      .map((language) => language.split('-')[0])
      .find((code) => codes.includes(code)) ?? FALLBACK_LANGUAGE
  );
}
