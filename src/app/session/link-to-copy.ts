import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-link-to-copy',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input #field readonly [value]="link()" [attr.aria-label]="label()" (focus)="field.select()" />
    <button type="button" class="text-button" (click)="copy()">
      <span aria-live="polite">{{
        (copied() ? 'session.copied' : 'session.copy') | transloco
      }}</span>
    </button>
  `,
  styles: `
    :host {
      display: flex;
      gap: 0.5rem;
    }
    input {
      flex: 1;
      min-inline-size: 0;
      min-block-size: 2.75rem;
      padding-inline: 0.75rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      background: var(--page);
      color: inherit;
    }
    button {
      flex: none;
    }
  `,
})
export class LinkToCopy {
  readonly link = input.required<string>();
  readonly label = input.required<string>();
  protected readonly copied = signal(false);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected async copy(): Promise<void> {
    this.copied.set(await this.write());
    setTimeout(() => this.copied.set(false), 2000);
  }

  private async write(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(this.link());
      return true;
    } catch {
      // The clipboard only exists on HTTPS. The old command also works without it.
      this.field().nativeElement.select();
      return document.execCommand('copy');
    }
  }
}
