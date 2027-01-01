import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppUpdate } from './app-update';

/** Offers a new version that is stored on this phone but not in use yet. */
@Component({
  selector: 'app-update-offer',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (update.isReady()) {
      <button type="button" class="text-button" (click)="update.use()">
        {{ 'version.update' | transloco }}
      </button>
    }
  `,
  styles: `
    :host:not(:has(button)) {
      display: none;
    }
    button {
      inline-size: 100%;
      border: 1px solid currentColor;
    }
  `,
})
export class UpdateOffer {
  protected readonly update = inject(AppUpdate);
}
