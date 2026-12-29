import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NewerRelease } from '../../app-version/newer-release';
import { Icon } from '../../common/ui/icon';
import { SidePanel } from '../../common/ui/side-panel';
import { Menu } from './menu';
import { MenuContent } from './menu-content';

/** Hides and shows the menu beside the page, or opens it above the page when there is no room beside it. */
@Component({
  selector: 'app-menu-button',
  imports: [Icon, MenuContent, SidePanel, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="icon-button"
      [attr.aria-haspopup]="menu.isWide() ? null : 'dialog'"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-label]="'menu.open' | transloco"
      (click)="toggle()"
    >
      <app-icon name="menu" />
    </button>
    @if (!menu.isWide()) {
      <app-side-panel [label]="'menu.open' | transloco" (opened)="newerRelease.check()">
        <app-menu-content (listed)="panel()?.close()" />
      </app-side-panel>
    }
  `,
})
export class MenuButton {
  protected readonly menu = inject(Menu);
  protected readonly newerRelease = inject(NewerRelease);
  protected readonly panel = viewChild(SidePanel);
  protected readonly isOpen = computed(() =>
    this.menu.isWide() ? this.menu.staysOpen() : (this.panel()?.isOpen() ?? false),
  );

  protected toggle(): void {
    if (this.menu.isWide()) this.menu.staysOpen.update((open) => !open);
    else this.panel()?.open();
  }
}
