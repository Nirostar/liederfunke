import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NewerRelease } from '../app-version/newer-release';
import { VersionNote } from '../app-version/version-note';
import { storedSignal } from '../common/stored-signal';
import { Icon } from '../common/ui/icon';
import { SidePanel } from '../common/ui/side-panel';
import { isWideScreen } from '../common/wide-screen';
import { LibraryMenu } from '../song-library/library-menu';

/** The burger button and its menu, which stays beside the page on wide screens and covers it on others. */
@Component({
  selector: 'app-main-menu',
  imports: [Icon, LibraryMenu, NgTemplateOutlet, SidePanel, TranslocoPipe, VersionNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="icon-button"
      [attr.aria-haspopup]="isWide() ? null : 'dialog'"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-label]="'menu.open' | transloco"
      (click)="toggle()"
    >
      <app-icon name="menu" />
    </button>
    @if (!isWide()) {
      <app-side-panel [label]="'menu.open' | transloco" (opened)="newerRelease.check()">
        <ng-container [ngTemplateOutlet]="content" />
      </app-side-panel>
    } @else if (staysOpen()) {
      <aside class="docked-menu" [attr.aria-label]="'menu.open' | transloco">
        <ng-container [ngTemplateOutlet]="content" />
      </aside>
    }
    <ng-template #content>
      <app-library-menu (listed)="showList()" />
      <app-version-note />
    </ng-template>
  `,
  styles: `
    aside {
      position: fixed;
      inset-block: 0;
      inset-inline-start: 0;
      display: flex;
      flex-direction: column;
      inline-size: var(--docked-menu);
      padding: max(0.75rem, env(safe-area-inset-top)) 0.75rem
        max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
      border-inline-end: 1px solid var(--line);
      background: var(--raised);
      overflow-y: auto;
    }
    app-version-note {
      margin-block-start: auto;
      padding-block-start: 1rem;
    }
  `,
})
export class MainMenu {
  private readonly router = inject(Router);
  protected readonly newerRelease = inject(NewerRelease);
  protected readonly isWide = isWideScreen();
  protected readonly staysOpen = storedSignal(
    'menuStaysOpen',
    true,
    (value) => typeof value === 'boolean',
  );
  private readonly panel = viewChild(SidePanel);
  protected readonly isOpen = computed(() =>
    this.isWide() ? this.staysOpen() : (this.panel()?.isOpen() ?? false),
  );

  constructor() {
    effect(() => {
      if (this.isWide() && this.staysOpen()) void this.newerRelease.check();
    });
  }

  protected toggle(): void {
    if (this.isWide()) this.staysOpen.update((open) => !open);
    else this.panel()?.open();
  }

  protected async showList(): Promise<void> {
    this.panel()?.close();
    await this.router.navigate(['/'], { queryParamsHandling: 'preserve' });
    window.scrollTo({ top: 0 });
  }
}
