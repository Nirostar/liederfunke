import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LinkToCopy } from '../common/ui/link-to-copy';
import { QrCode } from '../common/ui/qr-code';
import { Sheet } from '../common/ui/sheet';
import { ListedAccount, People } from './people';

interface ShownLink {
  readonly address: string;
  /** For whom it sets a new password. Invitations are for anybody. */
  readonly name: string | null;
}

/** All accounts with what an administrator can do with them. */
@Component({
  selector: 'app-people-list',
  imports: [LinkToCopy, QrCode, Sheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="primary-button" (click)="invite()">
      {{ 'accounts.invite' | transloco }}
    </button>
    <p role="alert">
      @if (people.problem(); as problem) {
        {{ 'accounts.problems.' + problem | transloco }}
      }
    </p>
    <ul>
      @for (account of people.accounts(); track account.id) {
        <li>
          <details name="account">
            <summary>
              <span class="name">{{ account.name }}</span>
              @if (account.isBlocked) {
                <span class="mark">{{ 'accounts.blocked' | transloco }}</span>
              } @else if (account.isAdministrator) {
                <span class="mark">{{ 'accounts.administrator' | transloco }}</span>
              }
            </summary>
            <div>
              @if (!account.isBlocked) {
                <button type="button" class="text-button" (click)="allowNewPassword(account)">
                  {{ 'accounts.allowNewPassword' | transloco }}
                </button>
              }
              <button
                type="button"
                class="text-button"
                (click)="people.change(account.id, { isAdministrator: !account.isAdministrator })"
              >
                {{
                  (account.isAdministrator
                    ? 'accounts.removeAdministrator'
                    : 'accounts.makeAdministrator'
                  ) | transloco
                }}
              </button>
              <button
                type="button"
                class="text-button"
                (click)="people.change(account.id, { isBlocked: !account.isBlocked })"
              >
                {{ (account.isBlocked ? 'accounts.unblock' : 'accounts.block') | transloco }}
              </button>
            </div>
          </details>
        </li>
      }
    </ul>
    <app-sheet
      [heading]="(link()?.name ? 'accounts.newPassword' : 'accounts.invite') | transloco"
      (closed)="link.set(null)"
    >
      @if (link(); as link) {
        <p>
          {{
            (link.name ? 'accounts.passwordLinkHint' : 'accounts.invitationHint')
              | transloco: { name: link.name }
          }}
        </p>
        <app-qr-code [text]="link.address" [label]="'accounts.qrCode' | transloco" />
        <app-link-to-copy [link]="link.address" [label]="'accounts.linkLabel' | transloco" />
      }
    </app-sheet>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      border-block-end: 1px solid var(--line);
    }
    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-block-size: 3rem;
      cursor: pointer;
    }
    .name {
      min-inline-size: 0;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .mark {
      flex: none;
      color: var(--muted);
      font-size: 0.875rem;
    }
    div {
      display: grid;
      justify-items: start;
      padding-block-end: 0.5rem;
    }
    div .text-button {
      text-align: start;
    }
    app-link-to-copy {
      margin-block-start: 1rem;
    }
  `,
})
export class PeopleList {
  protected readonly people = inject(People);
  protected readonly link = signal<ShownLink | null>(null);
  private readonly sheet = viewChild.required(Sheet);

  constructor() {
    void this.people.load();
  }

  protected async invite(): Promise<void> {
    this.show(await this.people.invite(), null);
  }

  protected async allowNewPassword({ id, name }: ListedAccount): Promise<void> {
    this.show(await this.people.allowNewPassword(id), name);
  }

  private show(address: string | undefined, name: string | null): void {
    if (!address) return;
    this.link.set({ address, name });
    this.sheet().open();
  }
}
