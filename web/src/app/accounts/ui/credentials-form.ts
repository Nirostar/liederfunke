import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Switch } from '../../common/ui/switch';

export interface Credentials {
  readonly name: string;
  readonly password: string;
}

/** Asks for user name and password in a way that password managers understand. */
@Component({
  selector: 'app-credentials-form',
  imports: [Switch, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="$event.preventDefault(); submit(name.value, password.value)">
      <label [for]="purpose() + '-name'">{{ 'accounts.name' | transloco }}</label>
      <input
        #name
        type="text"
        name="username"
        autocomplete="username"
        autocapitalize="none"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="next"
        required
        maxlength="30"
        [id]="purpose() + '-name'"
        [readOnly]="knownName() !== null"
        [value]="knownName() ?? ''"
      />
      <label [for]="purpose() + '-password'">
        {{ (purpose() === 'current' ? 'accounts.password' : 'accounts.newPassword') | transloco }}
      </label>
      <input
        #password
        name="password"
        enterkeyhint="done"
        required
        [id]="purpose() + '-password'"
        [type]="showsPassword() ? 'text' : 'password'"
        [attr.autocomplete]="purpose() + '-password'"
        [attr.minlength]="purpose() === 'new' ? 8 : null"
        [attr.aria-describedby]="purpose() === 'new' ? 'password-hint' : null"
      />
      @if (purpose() === 'new') {
        <p id="password-hint" class="hint">{{ 'accounts.passwordHint' | transloco }}</p>
      }
      <app-switch [label]="'accounts.showPassword' | transloco" [(on)]="showsPassword" />
      <p role="alert" class="problem">{{ problem() }}</p>
      <button type="submit" class="primary-button" [disabled]="isBusy()">
        {{ action() }}
      </button>
    </form>
  `,
  styles: `
    form {
      display: grid;
    }
    label {
      margin-block: 0.75rem 0.25rem;
      font-weight: 600;
    }
    input {
      inline-size: 100%;
      min-inline-size: 0;
      min-block-size: 3rem;
      padding-inline: 0.75rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      background: var(--page);
      color: inherit;
    }
    input:read-only {
      color: var(--muted);
    }
    .hint {
      margin: 0.25rem 0 0;
      color: var(--muted);
      font-size: 0.875rem;
    }
    .problem {
      margin: 0 0 0.75rem;
      color: var(--ember);
      font-weight: 600;
    }
    .problem:empty {
      margin: 0;
    }
  `,
})
export class CredentialsForm {
  /** Whether the person knows the password already or chooses a new one. */
  readonly purpose = input.required<'current' | 'new'>();
  readonly action = input.required<string>();
  /** The user name, if it cannot be chosen. */
  readonly knownName = input<string | null>(null);
  readonly problem = input<string | null>(null);
  readonly isBusy = input(false);
  readonly submitted = output<Credentials>();
  protected readonly showsPassword = signal(false);

  protected submit(name: string, password: string): void {
    // Browsers only offer to save a field that is a password field when the form is sent.
    this.showsPassword.set(false);
    this.submitted.emit({ name, password });
  }
}
