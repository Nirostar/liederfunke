import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from './icon';

const LONGEST_SLIDE = 500;

/** A modal panel that slides in from the side. It lies in a scroller, so that a finger can swipe it away. */
@Component({
  selector: 'app-side-panel',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog [attr.aria-label]="label()" (cancel)="slideOut($event)">
      <div #scroller class="scroller">
        <div #panel class="panel">
          <button
            type="button"
            class="icon-button"
            autofocus
            [attr.aria-label]="'menu.close' | transloco"
            (click)="close()"
          >
            <app-icon name="close" />
          </button>
          <ng-content />
        </div>
      </div>
    </dialog>
  `,
  styleUrl: './side-panel.css',
})
export class SidePanel {
  readonly label = input.required<string>();
  readonly opened = output();
  private readonly shown = signal(false);
  readonly isOpen = this.shown.asReadonly();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private hasAppeared = false;
  private closing?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      const panel = this.panel().nativeElement;
      dialog.addEventListener('click', (event) => {
        if (!panel.contains(event.target as Node)) this.close();
      });
      dialog.addEventListener('close', () => this.shown.set(false));
      const onePixel = 1 / window.innerWidth;
      const observer = new IntersectionObserver(
        (entries) => {
          const isVisible = entries.at(-1)!.intersectionRatio >= onePixel;
          if (!isVisible && this.hasAppeared) dialog.close();
          this.hasAppeared = isVisible;
        },
        { root: dialog, threshold: onePixel },
      );
      observer.observe(panel);
      destroyed.onDestroy(() => {
        observer.disconnect();
        clearTimeout(this.closing);
      });
    });
  }

  open(): void {
    const scroller = this.scroller().nativeElement;
    clearTimeout(this.closing);
    this.hasAppeared = false;
    this.dialog().nativeElement.showModal();
    this.shown.set(true);
    this.opened.emit();
    scroller.scrollTo({ left: scroller.scrollWidth, behavior: 'instant' });
    // The browser has to draw the start before it can slide from there.
    requestAnimationFrame(() => requestAnimationFrame(() => scroller.scrollTo({ left: 0 })));
  }

  close(): void {
    const scroller = this.scroller().nativeElement;
    scroller.scrollTo({ left: scroller.scrollWidth });
    // Another dialog that opens meanwhile stops the slide, and the panel would snap back.
    clearTimeout(this.closing);
    this.closing = setTimeout(() => this.dialog().nativeElement.close(), LONGEST_SLIDE);
  }

  protected slideOut(event: Event): void {
    if (!event.cancelable) return;
    event.preventDefault();
    this.close();
  }
}
