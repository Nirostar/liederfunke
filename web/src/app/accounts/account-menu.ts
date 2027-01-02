import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../common/ui/icon';
import { Account } from './account';
import { Reason, reasonOf } from '../common/server-request';

/** What the side menu offers for the own account. */
@Component({
  selector: 'app-account-menu',
  imports: [Icon, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (account.person(); as person) {
      @if (person.isAdministrator) {
        <a
          class="menu-entry"
          routerLink="/people"
          queryParamsHandling="preserve"
          (click)="left.emit()"
        >
          <app-icon name="session" />
          {{ 'accounts.people' | transloco }}
        </a>
      }
      <button type="button" class="menu-entry" [disabled]="isBusy()" (click)="signOut()">
        <app-icon name="account" />
        <span>{{ 'accounts.signOutName' | transloco: { name: person.name } }}</span>
      </button>
      <p role="alert">
        @if (problem(); as problem) {
          {{ 'accounts.problems.' + problem | transloco }}
        }
      </p>
    } @else {
      <button type="button" class="menu-entry" (click)="signIn()">
        <app-icon name="account" />
        {{ 'accounts.signIn' | transloco }}
      </button>
    }
  `,
  styles: `
    :host {
      flex: none;
      display: block;
    }
    span {
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }
    p {
      margin: 0;
      padding-inline: 0.75rem;
      color: var(--ember);
    }
  `,
})
export class AccountMenu {
  /** Something was chosen that takes the place of the menu. */
  readonly left = output();
  protected readonly account = inject(Account);
  protected readonly isBusy = signal(false);
  protected readonly problem = signal<Reason | null>(null);

  protected signIn(): void {
    this.left.emit();
    this.account.askToSignIn();
  }

  protected async signOut(): Promise<void> {
    this.isBusy.set(true);
    this.problem.set(null);
    try {
      await this.account.signOut();
    } catch (error) {
      this.problem.set(reasonOf(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
