import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MenuButton } from '../menu/menu-button';
import { ToolsOfOpenPage } from './top-bar-tools';

/** The bar above every page, with the menu and the tools of the open page. */
@Component({
  selector: 'app-top-bar',
  imports: [MenuButton, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header [class.without-tools]="!tools()">
      <app-menu-button />
      <ng-container [ngTemplateOutlet]="tools()" />
    </header>
  `,
  styles: `
    :host {
      position: sticky;
      inset-block-start: 0;
      z-index: 2;
      display: block;
    }
    header {
      display: grid;
      grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
      align-items: center;
      min-block-size: var(--top-bar);
      padding: env(safe-area-inset-top) max(0.5rem, env(safe-area-inset-right)) 0
        max(0.5rem, env(safe-area-inset-left));
      background: var(--page);
    }
    app-menu-button {
      justify-self: start;
    }
    @media (max-width: 24rem) {
      header {
        --segment-padding: 0.5rem;
      }
    }
    @supports (animation-timeline: scroll()) {
      .without-tools {
        background: transparent;
        animation: cover linear both;
        animation-timeline: scroll();
        animation-range: 0 3rem;
      }
    }
    @keyframes cover {
      to {
        background: var(--page);
      }
    }
  `,
})
export class TopBar {
  protected readonly tools = inject(ToolsOfOpenPage).template;
}
