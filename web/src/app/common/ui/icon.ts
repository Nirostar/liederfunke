import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PATHS = {
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  unfold: 'M10 7l5 5-5 5',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M8 5v14M16 5v14',
  previous: 'M17 6l-7 6 7 6M7 6v12',
  next: 'M7 6l7 6-7 6M17 6v12',
  search: 'M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20',
  smaller: 'M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20M7.75 10.5h5.5',
  larger:
    'M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20M7.75 10.5h5.5M10.5 7.75v5.5',
  minus: 'M5 12h14',
  session:
    'M12 12.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.5 19a5.5 5.5 0 0 1 11 0M4.5 12a2 2 0 1 1 1.6-3.2M19.5 12a2 2 0 1 0-1.6-3.2M2.5 17.5a4 4 0 0 1 2.3-3M21.5 17.5a4 4 0 0 0-2.3-3',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
  wishes: 'M4 6h16M4 12h9M4 18h6M17 12.5v8M13 16.5h8',
  plus: 'M5 12h14M12 5v14',
} as const;

export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" [class.filled]="name() === 'play'">
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    svg {
      inline-size: 1.5rem;
      block-size: 1.5rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .filled {
      fill: currentColor;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => PATHS[this.name()]);
}
