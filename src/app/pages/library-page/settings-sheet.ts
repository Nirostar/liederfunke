import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { InterfaceLanguage } from '../../localization/i18n';
import { LANGUAGES } from '../../localization/languages';
import { Sheet } from '../../common/ui/sheet';
import { APPEARANCES, Settings } from '../../song-viewer/viewer-settings';

@Component({
  selector: 'app-settings-sheet',
  imports: [Sheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'settings.title' | transloco">
      <fieldset>
        <legend>{{ 'settings.language' | transloco }}</legend>
        <div class="segments">
          @for (option of languages; track option.code) {
            <label [lang]="option.code">
              <input
                type="radio"
                name="language"
                [checked]="language.code() === option.code"
                (change)="language.code.set(option.code)"
              />
              {{ option.name }}
            </label>
          }
        </div>
      </fieldset>
      <fieldset>
        <legend>{{ 'settings.appearance' | transloco }}</legend>
        <div class="segments">
          @for (option of appearances; track option) {
            <label>
              <input
                type="radio"
                name="appearance"
                [checked]="settings.appearance() === option"
                (change)="settings.appearance.set(option)"
              />
              {{ 'settings.' + option | transloco }}
            </label>
          }
        </div>
      </fieldset>
      <label class="switch">
        {{ 'settings.keepScreenOn' | transloco }}
        <input
          type="checkbox"
          [checked]="settings.keepScreenOn()"
          (change)="settings.keepScreenOn.set(!settings.keepScreenOn())"
        />
      </label>
    </app-sheet>
  `,
})
export class SettingsSheet {
  protected readonly settings = inject(Settings);
  protected readonly language = inject(InterfaceLanguage);
  protected readonly languages = LANGUAGES;
  protected readonly appearances = APPEARANCES;
  private readonly sheet = viewChild.required(Sheet);

  open(): void {
    this.sheet().open();
  }
}
