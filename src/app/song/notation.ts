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
import { scrollIntoReadingArea } from './scroll-into-reading-area';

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
  readonly currentNote = input<number | null>(null);

  private readonly paper = viewChild.required<ElementRef<HTMLElement>>('paper');
  private readonly width = signal(0);
  private notes = new Map<number, Element[]>();
  private highlighted: readonly Element[] = [];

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
    const [tune] = abcjs.renderAbc(this.paper().nativeElement, this.music(), {
      add_classes: true,
      foregroundColor: 'currentColor',
      paddingleft: 0,
      paddingright: 0,
      paddingtop: 0,
      paddingbottom: 8,
      responsive: 'resize',
      staffwidth: Math.max(PHRASE_WIDTH, this.width()) / (this.size() / 100),
      visualTranspose: this.transpose(),
      format: {
        vocalfont: 'system-ui 15',
        gchordfont: 'system-ui 14 bold',
        tempofont: 'system-ui 12',
        partsfont: 'system-ui 13',
      },
    });
    this.notes = elementsByPosition(tune);
  }

  private highlight(): void {
    const position = this.currentNote();
    this.highlighted.forEach((element) => element.classList.remove('sounding'));
    this.highlighted = position === null ? [] : (this.notes.get(position) ?? []);
    this.highlighted.forEach((element) => element.classList.add('sounding'));
    if (this.highlighted.length) scrollIntoReadingArea(this.highlighted[0]);
  }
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
