import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Settings, SIZES } from '../../song-viewer/viewer-settings';
import { Icon } from '../../common/ui/icon';
import { Sheet } from '../../common/ui/sheet';

const MAX_TRANSPOSE = 6;

@Component({
  selector: 'app-adjust-sheet',
  imports: [Icon, Sheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'adjust.title' | transloco">
      @if (!follows()) {
        <div class="stepper" role="group" [attr.aria-label]="'adjust.key' | transloco">
          <span>{{ 'adjust.key' | transloco }}</span>
          <button
            type="button"
            class="icon-button"
            [disabled]="transpose() <= -maxTranspose"
            [attr.aria-label]="'adjust.lower' | transloco"
            (click)="transpose.set(transpose() - 1)"
          >
            <app-icon name="minus" />
          </button>
          <output data-testid="key">{{
            (keySignature().minor ? 'adjust.minor' : 'adjust.major')
              | transloco: { note: keySignature().note }
          }}</output>
          <button
            type="button"
            class="icon-button"
            [disabled]="transpose() >= maxTranspose"
            [attr.aria-label]="'adjust.raise' | transloco"
            (click)="transpose.set(transpose() + 1)"
          >
            <app-icon name="plus" />
          </button>
        </div>
      }
      <div class="stepper" role="group" [attr.aria-label]="'adjust.size' | transloco">
        <span>{{ 'adjust.size' | transloco }}</span>
        <button
          type="button"
          class="icon-button"
          [disabled]="settings.size() <= sizes.min"
          [attr.aria-label]="'adjust.smaller' | transloco"
          (click)="settings.size.set(settings.size() - sizes.step)"
        >
          <app-icon name="minus" />
        </button>
        <output>{{ settings.size() }} %</output>
        <button
          type="button"
          class="icon-button"
          [disabled]="settings.size() >= sizes.max"
          [attr.aria-label]="'adjust.larger' | transloco"
          (click)="settings.size.set(settings.size() + sizes.step)"
        >
          <app-icon name="plus" />
        </button>
      </div>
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
            [value]="tempo()"
            [attr.aria-valuetext]="shownTempo.value + ' %'"
            (input)="(shownTempo.value)"
            (change)="tempo.set(shownTempo.valueAsNumber)"
          />
        </div>
        <label class="switch">
          {{ 'adjust.melody' | transloco }}
          <input
            type="checkbox"
            [checked]="settings.playMelody()"
            (change)="settings.playMelody.set(!settings.playMelody())"
          />
        </label>
        @if (hasPrelude()) {
          <label class="switch">
            {{ 'adjust.prelude' | transloco }}
            <input
              type="checkbox"
              [checked]="playPrelude()"
              (change)="playPrelude.set(!playPrelude())"
            />
          </label>
        }
        <button
          type="button"
          class="text-button"
          [disabled]="transpose() === 0 && tempo() === 100"
          (click)="resetRequested.emit()"
        >
          {{ 'adjust.reset' | transloco }}
        </button>
      }
    </app-sheet>
  `,
  styles: `
    .stepper {
      display: grid;
      grid-template-columns: 1fr auto 7rem auto;
      align-items: center;
      min-block-size: 3.5rem;
      border-block-end: 1px solid var(--line);
    }
    output {
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    .tempo {
      display: grid;
      grid-template-columns: 1fr auto;
      padding-block: 0.875rem 0.25rem;
      border-block-end: 1px solid var(--line);
    }
    .tempo input {
      grid-column: 1 / -1;
    }
  `,
})
export class AdjustSheet {
  readonly keySignature = input.required<{ note: string; minor: boolean }>();
  readonly transpose = model.required<number>();
  readonly tempo = model.required<number>();
  /** Whether a leader decides about key and playback. */
  readonly follows = input.required<boolean>();
  readonly hasPrelude = input.required<boolean>();
  readonly playPrelude = model.required<boolean>();
  readonly resetRequested = output();

  protected readonly settings = inject(Settings);
  protected readonly sizes = SIZES;
  protected readonly maxTranspose = MAX_TRANSPOSE;
  private readonly sheet = viewChild.required(Sheet);

  open(): void {
    this.sheet().open();
  }
}
