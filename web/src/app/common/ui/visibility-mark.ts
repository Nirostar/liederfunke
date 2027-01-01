import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** A lock with a P, closed for private songs and open for public ones. */
@Component({
  selector: 'app-visibility-mark',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      [class.badge]="showsText()"
      [attr.role]="showsText() ? null : 'img'"
      [attr.aria-label]="showsText() ? null : (text() | transloco)"
      [attr.title]="text() | transloco"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path [attr.d]="shackle()" />
        <rect x="4" y="10" width="16" height="12" rx="2" />
        <path class="letter" d="M10.25 19.5v-7h2.25a2 2 0 0 1 0 4h-2.25" />
      </svg>
      @if (showsText()) {
        {{ text() | transloco }}
      }
    </span>
  `,
  styles: `
    :host,
    span {
      display: inline-flex;
      flex: none;
    }
    svg {
      inline-size: 1.25rem;
      block-size: 1.25rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .letter {
      stroke-width: 1.75;
    }
    .badge {
      align-items: center;
      gap: 0.1875rem;
      padding: 0.0625rem 0.375rem 0.0625rem 0.1875rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
      color: var(--muted);
      font-size: 0.75rem;
      line-height: 1;
    }
    .badge svg {
      inline-size: 1rem;
      block-size: 1rem;
    }
  `,
})
export class VisibilityMark {
  readonly isPublic = input.required<boolean>();
  /** Shows the word beside the lock instead of only on hover. */
  readonly showsText = input(false);
  protected readonly text = computed(() => (this.isPublic() ? 'song.public' : 'song.private'));
  protected readonly shackle = computed(() =>
    this.isPublic() ? 'M8 10V6a4 4 0 0 1 7.75-1.4' : 'M8 10V6a4 4 0 0 1 8 0v4',
  );
}
