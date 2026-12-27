import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionNavigation } from './session-navigation';

@Component({
  selector: 'app-leave-warning',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      role="alertdialog"
      aria-labelledby="leave-title"
      aria-describedby="leave-warning"
      (close)="navigation.asksBeforeLeaving.set(false)"
    >
      <h2 id="leave-title">{{ 'session.leaveTitle' | transloco }}</h2>
      <p id="leave-warning">{{ 'session.leaveWarning' | transloco }}</p>
      <div>
        <button type="button" class="text-button" (click)="navigation.leave()">
          {{ 'session.leave' | transloco }}
        </button>
        <button type="button" class="primary-button" autofocus (click)="dialog.close()">
          {{ 'session.stay' | transloco }}
        </button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      inline-size: min(100% - 2rem, 24rem);
      padding: 1.25rem;
      border: 0;
      border-radius: 1rem;
      background: var(--raised);
      color: var(--text);
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 0.5);
    }
    h2 {
      margin: 0;
      font-size: 1.125rem;
    }
    div {
      display: flex;
      flex-wrap: wrap;
      justify-content: end;
      gap: 0.5rem;
    }
  `,
})
export class LeaveWarning {
  protected readonly navigation = inject(SessionNavigation);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.navigation.asksBeforeLeaving()) dialog.showModal();
      else dialog.close();
    });
  }
}
