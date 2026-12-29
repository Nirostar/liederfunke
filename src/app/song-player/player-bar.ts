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
import { Player } from './player';
import { Icon } from '../common/ui/icon';
import { isScrollingAlong } from '../common/ui/scroll-into-reading-area';

/** Pixels that a finger may tremble. */
const TOLERATED_MOVEMENT = 6;

@Component({
  selector: 'app-player-bar',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [attr.aria-label]="'player.label' | transloco">
      <p class="message" role="status">
        @switch (player().state()) {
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
      <div class="positions">
        @if (player().lastPart() > 0) {
          <span aria-hidden="true">{{ 'player.wholeSong' | transloco }}</span>
          <input
            #songSlider
            class="whole-song"
            type="range"
            min="0"
            max="100"
            step="any"
            [value]="songPercent()"
            [attr.aria-label]="'player.positionInSong' | transloco"
            [attr.aria-valuetext]="roundedSongPercent() + ' %'"
            (input)="player().seekInSong(songSlider.valueAsNumber / 100)"
          />
          <span aria-hidden="true">{{ 'player.currentPart' | transloco }}</span>
        }
        <input
          #slider
          type="range"
          min="0"
          max="100"
          step="any"
          [value]="percent()"
          [attr.aria-label]="'player.position' | transloco"
          [attr.aria-valuetext]="roundedPercent() + ' %'"
          (input)="player().seek(slider.valueAsNumber / 100)"
        />
      </div>
      <div class="controls">
        <span class="verse">
          @if (player().isPrelude()) {
            {{ 'player.prelude' | transloco }}
          } @else if (player().isRefrain()) {
            {{ 'song.refrain' | transloco }}
          } @else if (verseCount() > 1) {
            {{ 'player.verse' | transloco: { current: player().verse() + 1, total: verseCount() } }}
          }
        </span>
        <button
          type="button"
          class="play"
          [attr.aria-label]="(player().isActive() ? 'player.pause' : 'player.play') | transloco"
          (click)="player().isActive() ? player().pause() : player().play()"
        >
          <app-icon [name]="player().isActive() ? 'pause' : 'play'" />
        </button>
        <span class="verse-buttons">
          @if (player().lastPart() > 0) {
            <button
              type="button"
              class="icon-button"
              [disabled]="player().verse() === 0"
              [attr.aria-label]="'player.previousVerse' | transloco"
              (click)="player().goToVerse(player().verse() - 1)"
            >
              <app-icon name="previous" />
            </button>
            <button
              type="button"
              class="icon-button"
              [disabled]="player().verse() >= player().lastPart()"
              [attr.aria-label]="'player.nextVerse' | transloco"
              (click)="player().goToVerse(player().verse() + 1)"
            >
              <app-icon name="next" />
            </button>
          }
        </span>
      </div>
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
  readonly player = input.required<Player>();
  readonly verseCount = input.required<number>();
  /** Whether this phone leads a session without reaching it. */
  readonly offline = input(false);
  protected readonly isScrolledAway = signal(false);
  protected readonly isHidden = computed(
    () => this.isScrolledAway() && this.player().state() !== 'failed',
  );
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private lastScroll = window.scrollY;
  protected readonly percent = computed(() => this.player().position() * 100);
  protected readonly roundedPercent = computed(() => Math.round(this.percent()));
  protected readonly songPercent = computed(() => this.player().songPosition() * 100);
  protected readonly roundedSongPercent = computed(() => Math.round(this.songPercent()));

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
