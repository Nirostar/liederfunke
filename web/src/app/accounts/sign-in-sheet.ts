import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Sheet } from '../common/ui/sheet';
import { Account } from './account';
import { Reason, reasonOf } from '../common/server-request';
import { Credentials, CredentialsForm } from './ui/credentials-form';

/** Lies above the open page, which therefore stays open. */
@Component({
  selector: 'app-sign-in-sheet',
  imports: [CredentialsForm, Sheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet
      [heading]="'accounts.signIn' | transloco"
      (closed)="account.wantsToSignIn.set(false)"
    >
      @if (account.wantsToSignIn()) {
        @if (account.otherAddress(); as address) {
          <p>{{ 'accounts.otherAddress' | transloco }}</p>
          <a [href]="address">{{ address }}</a>
        } @else {
          <app-credentials-form
            purpose="current"
            [action]="'accounts.signIn' | transloco"
            [isBusy]="isBusy()"
            [problem]="problem() && ('accounts.problems.' + problem() | transloco)"
            (submitted)="signIn($event)"
          />
          <p class="hint">{{ 'accounts.signInHint' | transloco }}</p>
        }
      }
    </app-sheet>
  `,
  styles: `
    a {
      display: flex;
      align-items: center;
      min-block-size: 2.75rem;
      color: var(--chord);
      overflow-wrap: anywhere;
    }
    .hint {
      color: var(--muted);
      font-size: 0.875rem;
    }
  `,
})
export class SignInSheet {
  protected readonly account = inject(Account);
  protected readonly isBusy = signal(false);
  protected readonly problem = signal<Reason | null>(null);
  private readonly sheet = viewChild.required(Sheet);

  constructor() {
    effect(() => {
      const isWanted = this.account.wantsToSignIn();
      const sheet = this.sheet();
      untracked(() => {
        if (!isWanted) return sheet.close();
        this.problem.set(null);
        sheet.open();
      });
    });
  }

  protected async signIn({ name, password }: Credentials): Promise<void> {
    this.isBusy.set(true);
    this.problem.set(null);
    try {
      await this.account.signIn(name, password);
    } catch (error) {
      this.problem.set(reasonOf(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
