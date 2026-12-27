import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { Verse } from '../songs/lead-sheet';
import { scrollIntoReadingArea } from './scroll-into-reading-area';

@Component({
  selector: 'app-lyrics',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (verse of verses(); track $index; let verseIndex = $index) {
      <section
        [attr.aria-label]="verse.label ? ('song.verse' | transloco: { label: verse.label }) : null"
      >
        @if (verse.label) {
          <span class="label" aria-hidden="true">{{ verse.label }}</span>
        }
        @for (line of verse.lines; track $index) {
          <p [lang]="language()">
            @for (word of line; track $index) {
              <span class="word">
                @for (syllable of word; track $index) {
                  <span
                    class="syllable"
                    [class.sounding]="
                      verseIndex === currentVerse() && syllable.start === soundingSyllable()
                    "
                    ><span class="chord">{{ syllable.chord || noChord }}</span
                    ><span>{{ syllable.text }}</span></span
                  >
                }</span
              >{{ ' ' }}
            }
          </p>
        }
      </section>
    }
  `,
  styleUrl: './lyrics.css',
  host: { '[style.font-size.%]': 'size()' },
})
export class Lyrics {
  readonly verses = input.required<readonly Verse[]>();
  readonly language = input('');
  readonly size = input(100);
  readonly currentVerse = input(0);
  readonly currentNote = input<number | null>(null);

  /** Keeps syllables without a chord on the same line as the others. */
  protected readonly noChord = '\u00a0';

  /** Notes without their own text belong to the last syllable before them. */
  protected readonly soundingSyllable = computed(() => {
    const note = this.currentNote();
    if (note === null) return null;
    const starts =
      this.verses()
        [this.currentVerse()]?.lines.flat(2)
        .map((syllable) => syllable.start) ?? [];
    return starts.findLast((start) => start <= note) ?? null;
  });

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    afterRenderEffect(() => {
      if (this.soundingSyllable() === null) return;
      const sounding = host.querySelector('.sounding');
      if (sounding) scrollIntoReadingArea(sounding);
    });
  }
}
