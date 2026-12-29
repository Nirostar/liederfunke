import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Shows and moves the position in the current part, and in the whole song if it has several parts. */
@Component({
  selector: 'app-position-sliders',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hasSeveralParts()) {
      <span aria-hidden="true">{{ 'player.wholeSong' | transloco }}</span>
      <input
        #song
        class="whole-song"
        type="range"
        min="0"
        max="100"
        step="any"
        [value]="percentOfSong()"
        [attr.aria-label]="'player.positionInSong' | transloco"
        [attr.aria-valuetext]="rounded(percentOfSong())"
        (input)="movedInSong.emit(song.valueAsNumber / 100)"
      />
      <span aria-hidden="true">{{ 'player.currentPart' | transloco }}</span>
    }
    <input
      #part
      type="range"
      min="0"
      max="100"
      step="any"
      [value]="percentOfPart()"
      [attr.aria-label]="'player.position' | transloco"
      [attr.aria-valuetext]="rounded(percentOfPart())"
      (input)="movedInPart.emit(part.valueAsNumber / 100)"
    />
  `,
  styles: `
    :host {
      display: grid;
      align-items: center;
      max-inline-size: 44rem;
      margin-inline: auto;
    }
    :host:has(.whole-song) {
      grid-template-columns: 2.75rem 1fr;
    }
    span {
      color: var(--muted);
      font-size: 0.875rem;
    }
  `,
})
export class PositionSliders {
  /** Positions from 0 to 1. */
  readonly inPart = input.required<number>();
  readonly inSong = input.required<number>();
  readonly hasSeveralParts = input.required<boolean>();
  readonly movedInPart = output<number>();
  readonly movedInSong = output<number>();

  protected readonly percentOfPart = computed(() => this.inPart() * 100);
  protected readonly percentOfSong = computed(() => this.inSong() * 100);

  protected rounded(percent: number): string {
    return `${Math.round(percent)} %`;
  }
}
