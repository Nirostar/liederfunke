import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import { Segments } from '../common/ui/segments';
import { ViewerSettings } from './viewer-settings';

/** Switches between sheet music and lyrics. */
@Component({
  selector: 'app-view-choice',
  imports: [Segments],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-segments
      name="view"
      [legend]="legend()"
      [hidesLegend]="true"
      [segments]="views()"
      [(value)]="settings.view"
    />
  `,
})
export class ViewChoice {
  protected readonly settings = inject(ViewerSettings);
  protected readonly legend = translateSignal('song.view');
  private readonly notes = translateSignal('song.notes');
  private readonly lyrics = translateSignal('song.lyrics');
  protected readonly views = computed(() => [
    { value: 'notes' as const, label: this.notes() },
    { value: 'lyrics' as const, label: this.lyrics() },
  ]);
}
