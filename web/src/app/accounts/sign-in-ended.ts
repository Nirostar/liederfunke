import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Account } from './account';

/** Explains why there are suddenly fewer songs. */
@Component({
  selector: 'app-sign-in-ended',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      @if (account.hasEnded()) {
        <section>
          <p>{{ 'accounts.ended' | transloco }}</p>
          <button type="button" class="text-button" (click)="account.hasEnded.set(false)">
            {{ 'close' | transloco }}
          </button>
          <button type="button" class="primary-button" (click)="signIn()">
            {{ 'accounts.signIn' | transloco }}
          </button>
        </section>
      }
    </div>
  `,
  styles: `
    div {
      position: fixed;
      inset-inline: 1rem;
      inset-block-end: calc(var(--follower-bar) + 1rem);
      z-index: 2;
      display: grid;
      place-items: center;
      pointer-events: none;
    }
    section {
      display: flex;
      flex-wrap: wrap;
      justify-content: end;
      gap: 0.5rem;
      max-inline-size: 28rem;
      padding: 0.75rem 1rem;
      border: 1px solid var(--line);
      border-radius: 1rem;
      background: var(--raised);
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.3);
      pointer-events: auto;
    }
    p {
      flex: 1 0 100%;
      margin: 0;
    }
  `,
})
export class SignInEnded {
  protected readonly account = inject(Account);

  protected signIn(): void {
    this.account.hasEnded.set(false);
    this.account.askToSignIn();
  }
}
