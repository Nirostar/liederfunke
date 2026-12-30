import { ChangeDetectionStrategy, Component, computed, inject, isDevMode } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { version } from '../../../../package.json';
import { NewerRelease } from './newer-release';

@Component({
  selector: 'app-version-note',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p>Liederfunke {{ version }}</p>
    @if (newerRelease.version(); as newer) {
      <a [href]="changes()" target="_blank" rel="noreferrer">
        {{ 'version.newer' | transloco: { version: newer } }}
      </a>
    }
  `,
  styles: `
    :host {
      display: block;
      padding-inline: 0.75rem;
      font-size: 0.875rem;
    }
    p {
      margin: 0;
      color: var(--muted);
    }
    a {
      display: flex;
      align-items: center;
      min-block-size: 2.75rem;
      color: var(--chord);
    }
  `,
})
export class VersionNote {
  protected readonly version = isDevMode() ? `${version}-dev` : version;
  protected readonly newerRelease = inject(NewerRelease);
  protected readonly changes = computed(
    () => `https://github.com/Nirostar/liederfunke/releases/tag/v${this.newerRelease.version()}`,
  );
}
