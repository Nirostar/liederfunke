import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Account } from './account';

/** Returns whenever the app is loaded, because nobody should get used to easy passwords. */
@Component({
  selector: 'app-dev-users-warning',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (account.hasDevUsers() && account.person()?.isAdministrator && !isClosed()) {
      <section role="alert">
        <p>{{ 'accounts.devUsersWarning' | transloco }}</p>
        <button type="button" (click)="isClosed.set(true)">{{ 'close' | transloco }}</button>
      </section>
    }
  `,
  styles: `
    :host {
      position: fixed;
      inset-inline: 0.5rem;
      inset-block-start: calc(var(--top-bar) + var(--player-bar));
      z-index: 2;
      display: grid;
      justify-items: center;
      pointer-events: none;
    }
    section {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      max-inline-size: 40rem;
      padding: 0.5rem 0.5rem 0.5rem 1rem;
      border-radius: 0.75rem;
      background: var(--ember);
      color: var(--on-ember);
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.3);
      pointer-events: auto;
    }
    p {
      margin: 0;
      min-inline-size: 0;
    }
    button {
      flex: none;
      min-block-size: 2.75rem;
      padding-inline: 0.75rem;
      border: 0;
      border-radius: 0.75rem;
      background: none;
      color: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    button:focus-visible {
      outline-color: currentColor;
    }
  `,
})
export class DevUsersWarning {
  protected readonly account = inject(Account);
  protected readonly isClosed = signal(false);
}
