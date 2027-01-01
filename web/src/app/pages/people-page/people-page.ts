import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Account } from '../../accounts/account';
import { PeopleList } from '../../accounts/people-list';

@Component({
  selector: 'app-people-page',
  imports: [PeopleList, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="narrow-page">
      <h1>{{ 'accounts.people' | transloco }}</h1>
      @if (isAdministrator()) {
        <app-people-list />
      } @else {
        <p role="alert">{{ 'accounts.onlyAdministrators' | transloco }}</p>
        @if (!account.person()) {
          <button type="button" class="primary-button" (click)="account.askToSignIn()">
            {{ 'accounts.signIn' | transloco }}
          </button>
        }
      }
    </main>
  `,
  styles: `
    h1 {
      margin: 0.5rem 0 1rem;
      font: 700 1.75rem/1.2 var(--title-font);
    }
  `,
})
export default class PeoplePage {
  protected readonly account = inject(Account);
  protected readonly isAdministrator = computed(
    () => this.account.person()?.isAdministrator ?? false,
  );
}
