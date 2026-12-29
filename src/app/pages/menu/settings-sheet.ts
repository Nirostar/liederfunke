import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { TranslocoPipe, translateSignal } from '@jsverse/transloco';
import { Segments } from '../../common/ui/segments';
import { Sheet } from '../../common/ui/sheet';
import { Switch } from '../../common/ui/switch';
import { InterfaceLanguage } from '../../localization/i18n';
import { LANGUAGES } from '../../localization/languages';
import { ViewerSettings } from '../../song-viewer/viewer-settings';

@Component({
  selector: 'app-settings-sheet',
  imports: [Segments, Sheet, Switch, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'settings.title' | transloco">
      <app-segments
        name="language"
        [legend]="'settings.language' | transloco"
        [segments]="languages"
        [(value)]="language.code"
      />
      <app-segments
        name="appearance"
        [legend]="'settings.appearance' | transloco"
        [segments]="appearances()"
        [(value)]="settings.appearance"
      />
      <app-switch [label]="'settings.keepScreenOn' | transloco" [(on)]="settings.keepScreenOn" />
    </app-sheet>
  `,
})
export class SettingsSheet {
  protected readonly settings = inject(ViewerSettings);
  protected readonly language = inject(InterfaceLanguage);
  protected readonly languages = LANGUAGES.map(({ code, name }) => ({
    value: code,
    label: name,
    language: code,
  }));
  private readonly system = translateSignal('settings.system');
  private readonly light = translateSignal('settings.light');
  private readonly dark = translateSignal('settings.dark');
  protected readonly appearances = computed(() => [
    { value: 'system' as const, label: this.system() },
    { value: 'light' as const, label: this.light() },
    { value: 'dark' as const, label: this.dark() },
  ]);
  private readonly sheet = viewChild.required(Sheet);

  open(): void {
    this.sheet().open();
  }
}
