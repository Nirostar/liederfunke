import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Account, LinkPurpose } from './account';
import { Reason, reasonOf } from '../common/server-request';
import { Credentials, CredentialsForm } from './ui/credentials-form';

/** What somebody can do with a link from an administrator or from the log of the server. */
@Component({
  selector: 'app-link-form',
  imports: [CredentialsForm, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (account.otherAddress(); as address) {
      <p role="alert">{{ 'accounts.otherAddress' | transloco }}</p>
      <a [href]="address">{{ address }}</a>
    } @else if (purpose(); as purpose) {
      <h1>{{ 'accounts.link.' + purpose.type + '.title' | transloco }}</h1>
      <p>{{ 'accounts.link.' + purpose.type + '.explanation' | transloco }}</p>
      <app-credentials-form
        purpose="new"
        [action]="'accounts.link.' + purpose.type + '.action' | transloco"
        [knownName]="purpose.name"
        [isBusy]="isBusy()"
        [problem]="problem() && ('accounts.problems.' + problem() | transloco)"
        (submitted)="use($event)"
      />
    } @else if (problem(); as problem) {
      <p role="alert">{{ 'accounts.problems.' + problem | transloco }}</p>
      @if (problem !== 'LINK_NOT_VALID') {
        <button type="button" class="primary-button" (click)="examine(secret())">
          {{ 'library.retry' | transloco }}
        </button>
      }
    } @else {
      <p role="status">{{ 'accounts.link.checking' | transloco }}</p>
    }
  `,
  styles: `
    h1 {
      margin: 0.5rem 0 0;
      font: 700 1.75rem/1.2 var(--title-font);
    }
    a {
      display: flex;
      align-items: center;
      min-block-size: 2.75rem;
      color: var(--chord);
      overflow-wrap: anywhere;
    }
  `,
})
export class LinkForm {
  readonly secret = input.required<string>();
  /** The person is signed in now. */
  readonly used = output();
  protected readonly account = inject(Account);
  protected readonly purpose = signal<LinkPurpose | null>(null);
  protected readonly problem = signal<Reason | null>(null);
  protected readonly isBusy = signal(false);

  constructor() {
    effect(() => {
      const secret = this.secret();
      untracked(() => void this.examine(secret));
    });
  }

  protected async examine(secret: string): Promise<void> {
    this.purpose.set(null);
    this.problem.set(null);
    try {
      this.purpose.set(await this.account.purposeOf(secret));
    } catch (error) {
      this.problem.set(reasonOf(error));
    }
  }

  protected async use({ name, password }: Credentials): Promise<void> {
    this.isBusy.set(true);
    this.problem.set(null);
    try {
      await this.account.useLink(this.secret(), name, password);
      this.used.emit();
    } catch (error) {
      const reason = reasonOf(error);
      this.problem.set(reason);
      if (reason === 'LINK_NOT_VALID') this.purpose.set(null);
    } finally {
      this.isBusy.set(false);
    }
  }
}
