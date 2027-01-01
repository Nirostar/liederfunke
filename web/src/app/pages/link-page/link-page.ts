import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LinkForm } from '../../accounts/link-form';

/** Opens with the secret behind `#`, which browsers do not send to the server. */
@Component({
  selector: 'app-link-page',
  imports: [LinkForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="narrow-page">
      <app-link-form [secret]="secret() ?? ''" (used)="goHome()" />
    </main>
  `,
})
export default class LinkPage {
  private readonly router = inject(Router);
  protected readonly secret = toSignal(inject(ActivatedRoute).fragment);

  protected goHome(): void {
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }
}
