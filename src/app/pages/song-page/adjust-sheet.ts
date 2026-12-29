import { ChangeDetectionStrategy, Component, inject, input, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Sheet } from '../../common/ui/sheet';
import { Stepper } from '../../common/ui/stepper';
import { Switch } from '../../common/ui/switch';
import { PlayerSettings } from '../../song-player/player-settings';
import { SIZES, ViewerSettings } from '../../song-viewer/viewer-settings';
import { OpenSong } from './open-song';

const MAX_TRANSPOSE = 6;

@Component({
  selector: 'app-adjust-sheet',
  imports: [Sheet, Stepper, Switch, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'adjust.title' | transloco">
      @if (!follows()) {
        <app-stepper
          [label]="'adjust.key' | transloco"
          [decreaseLabel]="'adjust.lower' | transloco"
          [increaseLabel]="'adjust.raise' | transloco"
          [min]="-maxTranspose"
          [max]="maxTranspose"
          [(value)]="opened().transpose"
        >
          <span data-testid="key">{{
            (opened().key().minor ? 'adjust.minor' : 'adjust.major')
              | transloco: { note: opened().key().note }
          }}</span>
        </app-stepper>
      }
      <app-stepper
        [label]="'adjust.size' | transloco"
        [decreaseLabel]="'adjust.smaller' | transloco"
        [increaseLabel]="'adjust.larger' | transloco"
        [min]="sizes.min"
        [max]="sizes.max"
        [step]="sizes.step"
        [(value)]="viewerSettings.size"
        >{{ viewerSettings.size() }} %</app-stepper
      >
      @if (!follows()) {
        <div class="tempo">
          <label for="tempo">{{ 'adjust.tempo' | transloco }}</label>
          <output>{{ shownTempo.value }} %</output>
          <input
            #shownTempo
            id="tempo"
            type="range"
            min="50"
            max="150"
            step="5"
            [value]="opened().tempo()"
            [attr.aria-valuetext]="shownTempo.value + ' %'"
            (input)="(shownTempo.value)"
            (change)="opened().tempo.set(shownTempo.valueAsNumber)"
          />
        </div>
        <app-switch [label]="'adjust.melody' | transloco" [(on)]="playerSettings.playMelody" />
        @if (opened().hasPrelude()) {
          <app-switch [label]="'adjust.prelude' | transloco" [(on)]="opened().playPrelude" />
        }
        <button
          type="button"
          class="text-button"
          [disabled]="opened().hasOriginalKeyAndTempo()"
          (click)="opened().resetKeyAndTempo()"
        >
          {{ 'adjust.reset' | transloco }}
        </button>
      }
    </app-sheet>
  `,
  styles: `
    .tempo {
      display: grid;
      grid-template-columns: 1fr auto;
      padding-block: 0.875rem 0.25rem;
      border-block-end: 1px solid var(--line);
    }
    .tempo output {
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    .tempo input {
      grid-column: 1 / -1;
    }
  `,
})
export class AdjustSheet {
  readonly opened = input.required<OpenSong>();
  /** Whether a leader decides about key and playback. */
  readonly follows = input.required<boolean>();

  protected readonly viewerSettings = inject(ViewerSettings);
  protected readonly playerSettings = inject(PlayerSettings);
  protected readonly sizes = SIZES;
  protected readonly maxTranspose = MAX_TRANSPOSE;
  private readonly sheet = viewChild.required(Sheet);

  open(): void {
    this.sheet().open();
  }
}
