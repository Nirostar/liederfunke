import { inject, Service, signal } from '@angular/core';
import { Account } from './account';
import { askServer, Reason, reasonOf } from '../common/server-request';

export interface ListedAccount {
  readonly id: string;
  readonly name: string;
  readonly isAdministrator: boolean;
  readonly isBlocked: boolean;
}

export type AccountChange = Partial<Pick<ListedAccount, 'isAdministrator' | 'isBlocked'>>;

interface AllAccounts {
  readonly accounts: readonly ListedAccount[];
}

/** All accounts, for administrators. */
@Service()
export class People {
  private readonly account = inject(Account);
  readonly accounts = signal<readonly ListedAccount[] | null>(null);
  readonly problem = signal<Reason | null>(null);

  async load(): Promise<void> {
    await this.attempt(async () => this.show(await askServer('accounts')));
  }

  async change(id: string, change: AccountChange): Promise<void> {
    await this.attempt(async () => this.show(await askServer(`accounts/${id}`, change)));
    // Administrators can also change their own account.
    void this.account.check();
  }

  invite(): Promise<string | undefined> {
    return this.newLink('invitations');
  }

  allowNewPassword(id: string): Promise<string | undefined> {
    return this.newLink(`accounts/${id}/new-password`);
  }

  private newLink(path: string): Promise<string | undefined> {
    return this.attempt(async () => (await askServer<{ link: string }>(path, {})).link);
  }

  private show({ accounts }: AllAccounts): void {
    this.accounts.set(accounts);
  }

  private async attempt<T>(action: () => Promise<T>): Promise<T | undefined> {
    this.problem.set(null);
    try {
      return await action();
    } catch (error) {
      this.problem.set(reasonOf(error));
      return undefined;
    }
  }
}
