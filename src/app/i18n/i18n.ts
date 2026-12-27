import {
  effect,
  EnvironmentProviders,
  inject,
  isDevMode,
  provideEnvironmentInitializer,
  Service,
} from '@angular/core';
import {
  provideTransloco,
  Translation,
  TranslocoLoader,
  TranslocoService,
} from '@jsverse/transloco';
import { storedSignal } from '../settings/stored-signal';
import { FALLBACK_LANGUAGE, LANGUAGES, preferredLanguage } from './languages';

@Service()
class TranslationLoader implements TranslocoLoader {
  async getTranslation(language: string): Promise<Translation> {
    const response = await fetch(`i18n/${language}.json`);
    if (!response.ok)
      throw new Error(`The translation "${language}" answered with status ${response.status}`);
    return response.json();
  }
}

@Service()
export class InterfaceLanguage {
  readonly code = storedSignal('language', preferredLanguage(navigator.languages), (value) =>
    LANGUAGES.some((language) => language.code === value),
  );

  constructor() {
    const transloco = inject(TranslocoService);
    effect(() => {
      transloco.setActiveLang(this.code());
      document.documentElement.lang = this.code();
    });
  }
}

export function provideTranslations(): (
  EnvironmentProviders | ReturnType<typeof provideTransloco>
)[] {
  return [
    provideTransloco({
      config: {
        availableLangs: LANGUAGES.map((language) => language.code),
        defaultLang: preferredLanguage(navigator.languages),
        fallbackLang: FALLBACK_LANGUAGE,
        missingHandler: { useFallbackTranslation: true },
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslationLoader,
    }),
    provideEnvironmentInitializer(() => void inject(InterfaceLanguage)),
  ];
}
