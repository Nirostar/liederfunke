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
import { abcjs } from '../songs/abcjs';
import { lyricIndexes } from '../songs/lead-sheet';
import { scrollIntoReadingArea } from './scroll-into-reading-area';
import { spaceWords } from './space-words';
import { longestLineInBars, splitPhrases } from './split-phrases';

/** Width at which a line with one phrase has comfortable spacing. */
const PHRASE_WIDTH = 440;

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
  readonly currentNote = input<number | null>(null);

  private readonly paper = viewChild.required<ElementRef<HTMLElement>>('paper');
  private readonly width = signal(0);
  private notes = new Map<number, Element[]>();
  /** For every note, the element with its words in each verse. Held notes have none. */
  private words = new Map<number, (Element | undefined)[]>();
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
    this.words = wordsByPosition(this.notes, lyricIndexes(abcjs.parseOnly(this.music())[0]));
  }

  private drawLines(width: number, maxBars = Infinity): TuneObject {
    return abcjs.renderAbc(this.paper().nativeElement, this.music(), {
      add_classes: true,
      afterParsing: (tune) => {
        spaceWords(tune);
        splitPhrases(tune, maxBars);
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
    const position = this.currentNote();
    this.highlighted.forEach((element) => element.classList.remove('sounding'));
    this.highlighted = position === null ? [] : (this.notes.get(position) ?? []);
    this.highlighted.forEach((element) => element.classList.add('sounding'));

    this.sungWord?.classList.remove('sung');
    this.sungWord = position === null ? undefined : this.wordAt(position);
    this.sungWord?.classList.add('sung');

    if (this.highlighted.length) scrollIntoReadingArea(this.highlighted[0]);
  }

  /** While a note is held without its own word, the last word before it is still being sung. */
  private wordAt(position: number): Element | undefined {
    const verse = this.currentVerse();
    return [...this.words]
      .filter(([start, verses]) => start <= position && verses[verse])
      .at(-1)?.[1][verse];
  }
}

function wordsByPosition(
  notes: Map<number, Element[]>,
  lyricIndexes: Map<number, readonly number[]>,
): Map<number, (Element | undefined)[]> {
  return new Map(
    [...notes].map(([start, elements]) => {
      const lines = elements.flatMap((element) => [
        ...element.querySelectorAll('.abcjs-lyric tspan'),
      ]);
      const verses = lyricIndexes.get(start) ?? [];
      return [
        start,
        verses.map((index) => (lines[index]?.textContent.trim() ? lines[index] : undefined)),
      ];
    }),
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
