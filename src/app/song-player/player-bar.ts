import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PartName } from './part-name';
import { Player } from './player';
import { PlayerControls } from './ui/player-controls';
import { PositionSliders } from './ui/position-sliders';
import { isScrollingAlong } from '../common/ui/scroll-into-reading-area';

/** Pixels that a finger may tremble. */
const TOLERATED_MOVEMENT = 6;

/** The player at the top of a song. The content is a button for its settings. */
@Component({
  selector: 'app-player-bar',
  imports: [PartName, PlayerControls, PositionSliders, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [attr.aria-label]="'player.label' | transloco">
      <p class="message" role="status">
        @switch (player.state()) {
          @case ('loading') {
            {{ 'player.loading' | transloco }}
          }
          @case ('failed') {
            {{ 'player.failed' | transloco }}
          }
          @default {
            @if (offline()) {
              {{ 'session.noConnection' | transloco }}
            }
          }
        }
      </p>
      <app-position-sliders
        [inPart]="player.position()"
        [inSong]="player.songPosition()"
        [hasSeveralParts]="player.lastPart() > 0"
        (movedInPart)="player.seek($event)"
        (movedInSong)="player.seekInSong($event)"
      />
      <app-player-controls
        [isActive]="player.isActive()"
        [part]="player.verse()"
        [lastPart]="player.lastPart()"
        (played)="player.play()"
        (paused)="player.pause()"
        (partChosen)="player.goToVerse($event)"
      >
        <app-part-name />
        <ng-container ngProjectAs="[barAction]"><ng-content /></ng-container>
      </app-player-controls>
    </section>
  `,
  styleUrl: './player-bar.css',
  host: {
    '[class.hidden]': 'isHidden()',
    '(window:scroll)': 'hideOrShow()',
    '(focusin)': 'isScrolledAway.set(false)',
  },
})
export class PlayerBar {
  /** Whether this phone leads a session without reaching it. */
  readonly offline = input(false);
  protected readonly player = inject(Player);
  protected readonly isScrolledAway = signal(false);
  protected readonly isHidden = computed(
    () => this.isScrolledAway() && this.player.state() !== 'failed',
  );
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private lastScroll = window.scrollY;

  protected hideOrShow(): void {
    // iPhones report places beyond both ends while the page bounces back.
    const end = document.documentElement.scrollHeight - window.innerHeight;
    const scroll = Math.max(0, Math.min(window.scrollY, end));
    const movement = scroll - this.lastScroll;
    if (isScrollingAlong()) {
      this.lastScroll = scroll;
    } else if (scroll < this.element.offsetHeight) {
      this.lastScroll = scroll;
      this.isScrolledAway.set(false);
    } else if (Math.abs(movement) > TOLERATED_MOVEMENT) {
      this.lastScroll = scroll;
      this.isScrolledAway.set(movement > 0);
    }
  }
}
