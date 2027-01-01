import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** A modal panel at the bottom of the screen, within reach of the thumb. */
@Component({
  selector: 'app-sheet',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog closedby="any" [attr.aria-label]="heading()" (close)="closed.emit()">
      <header>
        <h2>{{ heading() }}</h2>
        <button type="button" class="text-button" (click)="dialog.close()">
          {{ 'close' | transloco }}
        </button>
      </header>
      <ng-content />
    </dialog>
  `,
  styles: `
    dialog {
      inline-size: min(100%, 32rem);
      max-inline-size: none;
      max-block-size: 85dvh;
      margin: auto auto 0;
      padding: 0.75rem max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom))
        max(1rem, env(safe-area-inset-left));
      border: 0;
      border-radius: 1rem 1rem 0 0;
      background: var(--raised);
      color: var(--text);
      overflow-y: auto;
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 0.5);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    h2 {
      margin: 0;
      font-size: 1.125rem;
    }
  `,
})
export class Sheet {
  readonly heading = input.required<string>();
  readonly closed = output();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  close(): void {
    this.dialog().nativeElement.close();
  }
}
