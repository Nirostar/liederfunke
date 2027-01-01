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
import type { SoundingNote } from '../../common/music/place';
import type { Syllable, Verse, Word } from '../lead-sheet';
import { scrollIntoReadingArea } from '../../common/ui/scroll-into-reading-area';

@Component({
  selector: 'app-lyrics',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (verse of verses(); track $index; let verseIndex = $index) {
      <section
        [attr.aria-label]="
          verse.isRefrain
            ? ('song.refrain' | transloco)
            : verse.label
              ? ('song.verse' | transloco: { label: verse.label })
              : null
        "
      >
        @if (verse.label) {
          <span class="label" aria-hidden="true">{{ verse.label }}</span>
        }
        @for (line of verse.lines; track $index) {
          <p [lang]="language()">
            @for (word of line; track $index) {
              <span class="word">
                @for (syllable of word; track $index; let index = $index) {
                  <span
                    class="syllable"
                    [class.continued]="isContinued(word, index)"
                    [class.overhanging]="hasRoomForChord(word, index)"
                    [class.sounding]="
                      verseIndex === currentVerse() && syllable === soundingSyllable()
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
  readonly currentNote = input<SoundingNote | null>(null);

  /** Keeps syllables without a chord on the same line as the others. */
  protected readonly noChord = '\u00a0';

  /** Notes without their own text belong to the last syllable before them. */
  protected readonly soundingSyllable = computed(() => {
    const note = this.currentNote();
    if (note === null) return null;
    const syllables: Syllable[] = this.verses()[this.currentVerse()]?.lines.flat(2) ?? [];
    return (
      syllables.findLast(
        ({ start, section, passes }) =>
          start <= note.start && (section !== note.section || passes.includes(note.pass)),
      ) ?? null
    );
  });

  protected isContinued(word: Word, index: number): boolean {
    return word.slice(index + 1).some((syllable) => syllable.text);
  }

  /** Whether the chord can reach over the next syllables without touching the next chord. */
  protected hasRoomForChord(word: Word, index: number): boolean {
    const nextChord = word.findIndex((syllable, other) => other > index && syllable.chord);
    const covered = word.slice(index, nextChord < 0 ? undefined : nextChord);
    const text = covered.map((syllable) => syllable.text).join('');
    return covered.length > 1 && text.length > word[index].chord.length;
  }

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    afterRenderEffect(() => {
      if (this.soundingSyllable() === null) return;
      const sounding = host.querySelector('.sounding');
      if (!sounding) return;
      const lines = [...host.querySelectorAll('p')];
      const current = lines.findIndex((line) => line.contains(sounding));
      scrollIntoReadingArea(sounding, lines[current], lines[current + 1]);
    });
  }
}
