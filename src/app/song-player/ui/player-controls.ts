import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../../common/ui/icon';

/** Starts, stops and changes between the parts of a song. The content names the current part, and may add a button. */
@Component({
  selector: 'app-player-controls',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="part"><ng-content /></span>
    <span class="buttons">
      @if (lastPart() > 0) {
        <button
          type="button"
          class="icon-button"
          [disabled]="part() === 0"
          [attr.aria-label]="'player.previousVerse' | transloco"
          (click)="partChosen.emit(part() - 1)"
        >
          <app-icon name="previous" />
        </button>
      }
      <button
        type="button"
        class="play"
        [attr.aria-label]="(isActive() ? 'player.pause' : 'player.play') | transloco"
        (click)="isActive() ? paused.emit() : played.emit()"
      >
        <app-icon [name]="isActive() ? 'pause' : 'play'" />
      </button>
      @if (lastPart() > 0) {
        <button
          type="button"
          class="icon-button"
          [disabled]="part() >= lastPart()"
          [attr.aria-label]="'player.nextVerse' | transloco"
          (click)="partChosen.emit(part() + 1)"
        >
          <app-icon name="next" />
        </button>
      }
    </span>
    <span class="action"><ng-content select="[barAction]" /></span>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      max-inline-size: 44rem;
      margin-inline: auto;
    }
    .part {
      color: var(--muted);
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
    .buttons {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }
    .action {
      justify-self: end;
    }
    .play {
      display: grid;
      place-items: center;
      inline-size: 3.5rem;
      block-size: 3.5rem;
      border: 0;
      border-radius: 50%;
      background: var(--ember);
      color: var(--on-ember);
      cursor: pointer;
    }
  `,
})
export class PlayerControls {
  readonly isActive = input.required<boolean>();
  readonly part = input.required<number>();
  readonly lastPart = input.required<number>();
  readonly played = output();
  readonly paused = output();
  readonly partChosen = output<number>();
}
