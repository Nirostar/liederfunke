import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Sheet } from '../../common/ui/sheet';
import { Stepper } from '../../common/ui/stepper';
import { Switch } from '../../common/ui/switch';
import { PlayerSettings } from '../../song-player/player-settings';
import { OpenSong } from './open-song';

const MAX_TRANSPOSE = 6;

@Component({
  selector: 'app-adjust-sheet',
  imports: [Sheet, Stepper, Switch, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'adjust.title' | transloco">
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
      <div class="tempo">
        <label for="tempo">{{ 'adjust.tempo' | transloco }}</label>
        <output>{{ shownTempo() }} %</output>
        <input
          #tempo
          id="tempo"
          type="range"
          min="50"
          max="150"
          step="5"
          [value]="opened().tempo()"
          [attr.aria-valuetext]="shownTempo() + ' %'"
          (input)="shownTempo.set(tempo.valueAsNumber)"
          (change)="opened().tempo.set(tempo.valueAsNumber)"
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

  protected readonly playerSettings = inject(PlayerSettings);
  /** Follows the finger, while the music changes only when it lets go. */
  protected readonly shownTempo = linkedSignal(() => this.opened().tempo());
  protected readonly maxTranspose = MAX_TRANSPOSE;
  private readonly sheet = viewChild.required(Sheet);

  open(): void {
    this.sheet().open();
  }
}
