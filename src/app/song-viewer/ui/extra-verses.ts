import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ExtraVerse } from '../../common/songs/song';

/** Verses that are not aligned to the notes. */
@Component({
  selector: 'app-extra-verses',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (verse of verses(); track $index) {
      <section>
        <span>{{ verse.label }}</span>
        @for (line of verse.lines; track $index) {
          <p>{{ line }}</p>
        }
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    section {
      position: relative;
      padding-inline-start: 1.875em;
      margin-block: 1.75em;
    }
    p,
    span {
      margin: 0;
      font-size: 1.25em;
      line-height: 1.5;
    }
    span {
      position: absolute;
      inset-inline-start: 0;
      color: var(--muted);
      font-weight: 700;
    }
  `,
  host: { '[style.font-size.%]': 'size()' },
})
export class ExtraVerses {
  readonly verses = input.required<readonly ExtraVerse[]>();
  /** Percentage of the normal size. */
  readonly size = input(100);
}
