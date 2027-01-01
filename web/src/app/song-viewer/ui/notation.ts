import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { TuneObject } from 'abcjs';
import { abcjs } from '../../common/music/abcjs';
import type { SoundingNote } from '../../common/music/place';
import { NotePlace, readSungTune, SungTune } from '../../common/music/sung-words';
import { scrollIntoReadingArea } from '../../common/ui/scroll-into-reading-area';
import { removeRepeatedNaturals } from './line-keys';
import { spaceWords } from './space-words';
import { longestLineInBars, splitPhrases } from './split-phrases';

/** Width at which a line with one phrase has comfortable spacing. */
const PHRASE_WIDTH = 440;

/** The elements with the words of a note, by verse and pass. Held notes have none. */
interface WordsOfNote extends NotePlace {
  readonly elements: readonly (readonly (Element | undefined)[])[];
}

@Component({
  selector: 'app-notation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #paper role="img" [attr.aria-label]="label()"></div>`,
  styleUrl: './notation.css',
})
export class Notation {
  readonly music = input.required<string>();
  readonly label = input.required<string>();
  readonly transpose = input(0);
  /** Percentage of the normal size. */
  readonly size = input(100);
  readonly currentVerse = input(0);
  readonly currentNote = input<SoundingNote | null>(null);

  private readonly paper = viewChild.required<ElementRef<HTMLElement>>('paper');
  private readonly width = signal(0);
  private notes = new Map<number, Element[]>();
  private words = new Map<number, WordsOfNote>();
  private highlighted: readonly Element[] = [];
  private sungWord: Element | undefined;

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const observer = new ResizeObserver(([entry]) =>
      this.width.set(Math.floor(entry.contentRect.width)),
    );
    observer.observe(host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());

    afterRenderEffect(() => this.draw());
    afterRenderEffect(() => this.highlight());
  }

  private draw(): void {
    if (!this.width()) return;
    const normalWidth = Math.max(PHRASE_WIDTH, this.width());
    let tune = this.drawLines(normalWidth);
    const scale = this.size() / 100;
    if (scale !== 1) {
      const width = this.drawnWidth() / scale;
      let maxBars = longestLineInBars(tune);
      tune = this.drawLines(width);
      while (this.drawnWidth() > width + 1 && maxBars > 1) tune = this.drawLines(width, --maxBars);
    }
    this.notes = elementsByPosition(tune);
    this.words = wordsByPosition(
      this.notes,
      readSungTune(abcjs.parseOnly(this.music())[0], this.music()),
    );
  }

  private drawLines(width: number, maxBars = Infinity): TuneObject {
    return abcjs.renderAbc(this.paper().nativeElement, this.music(), {
      add_classes: true,
      afterParsing: (tune) => {
        spaceWords(tune);
        splitPhrases(tune, maxBars);
        removeRepeatedNaturals(tune);
        return tune;
      },
      foregroundColor: 'currentColor',
      paddingleft: 0,
      paddingright: 0,
      paddingtop: 0,
      paddingbottom: 8,
      responsive: 'resize',
      selectTypes: false,
      staffwidth: width,
      visualTranspose: this.transpose(),
      format: {
        vocalfont: 'system-ui 15',
        gchordfont: 'system-ui 14 bold',
        tempofont: 'system-ui 12',
        partsfont: 'system-ui 13',
      },
    })[0];
  }

  /** Lines that need more space than requested make the drawing wider. */
  private drawnWidth(): number {
    return this.paper().nativeElement.querySelector('svg')!.viewBox.baseVal.width;
  }

  private highlight(): void {
    const note = this.currentNote();
    this.highlighted.forEach((element) => element.classList.remove('sounding'));
    this.highlighted = note === null ? [] : (this.notes.get(note.start) ?? []);
    this.highlighted.forEach((element) => element.classList.add('sounding'));

    this.sungWord?.classList.remove('sung');
    this.sungWord = note === null ? undefined : this.wordAt(note);
    this.sungWord?.classList.add('sung');

    if (this.highlighted.length) this.scrollAlong(this.highlighted[0]);
  }

  private scrollAlong(sung: Element): void {
    const lines = [...this.paper().nativeElement.querySelectorAll('.abcjs-staff-wrapper')];
    const current = lines.findIndex((line) => line.contains(sung));
    scrollIntoReadingArea(sung, lines[current] ?? sung, lines[current + 1]);
  }

  /** While a note is held without its own word, the last word before it is still being sung. */
  private wordAt(note: SoundingNote): Element | undefined {
    const verse = this.currentVerse();
    let word: Element | undefined;
    for (const [start, { section, passes, elements }] of this.words) {
      const isSameSection = section === note.section;
      if (start > note.start || (isSameSection && !passes.includes(note.pass))) continue;
      word = elements[verse]?.[isSameSection ? note.pass : passes.at(-1)!] ?? word;
    }
    return word;
  }
}

function wordsByPosition(
  notes: Map<number, Element[]>,
  { lines, places }: SungTune,
): Map<number, WordsOfNote> {
  return new Map(
    lines.flatMap(({ notes: sungNotes, words }) =>
      sungNotes.map(({ startChar }) => {
        const drawn = (notes.get(startChar) ?? []).flatMap((element) => [
          ...element.querySelectorAll('.abcjs-lyric tspan'),
        ]);
        const elements = words.map((passes) =>
          passes.map((index) => drawn.find((line, at) => at === index && line.textContent.trim())),
        );
        return [startChar, { ...places.get(startChar)!, elements }] as const;
      }),
    ),
  );
}

function elementsByPosition(tune: TuneObject): Map<number, Element[]> {
  const positions = new Map<number, Element[]>();
  for (const line of tune.lines) {
    for (const item of line.staff?.flatMap((staff) => staff.voices?.flat() ?? []) ?? []) {
      if (item.el_type !== 'note') continue;
      const drawn = (item as unknown as { abselem?: { elemset?: Element[] } }).abselem?.elemset;
      if (drawn) positions.set(item.startChar, drawn.filter(Boolean));
    }
  }
  return positions;
}
