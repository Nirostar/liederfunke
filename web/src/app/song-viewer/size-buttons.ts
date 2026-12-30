import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../common/ui/icon';
import { SIZES, ViewerSettings } from './viewer-settings';

@Component({
  selector: 'app-size-buttons',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="icon-button"
      [disabled]="settings.size() <= sizes.min"
      [attr.aria-label]="'size.smaller' | transloco"
      (click)="changeBy(-sizes.step)"
    >
      <app-icon name="smaller" />
    </button>
    <button
      type="button"
      class="icon-button"
      [disabled]="settings.size() >= sizes.max"
      [attr.aria-label]="'size.larger' | transloco"
      (click)="changeBy(sizes.step)"
    >
      <app-icon name="larger" />
    </button>
    <output class="visually-hidden">{{ settings.size() }} %</output>
  `,
  styles: `
    :host {
      display: flex;
    }
  `,
})
export class SizeButtons {
  protected readonly settings = inject(ViewerSettings);
  protected readonly sizes = SIZES;

  protected changeBy(step: number): void {
    this.settings.size.update((size) => Math.min(SIZES.max, Math.max(SIZES.min, size + step)));
  }
}
