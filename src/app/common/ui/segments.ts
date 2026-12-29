import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface Segment<T> {
  readonly value: T;
  readonly label: string;
  /** Language of the label, if it differs from the interface. */
  readonly language?: string;
}

/** A choice between a few values that are all visible. */
@Component({
  selector: 'app-segments',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset [class.bare]="hidesLegend()">
      <legend [class.visually-hidden]="hidesLegend()">{{ legend() }}</legend>
      <div>
        @for (segment of segments(); track segment.value) {
          <label [attr.lang]="segment.language">
            <input
              type="radio"
              [name]="name()"
              [checked]="value() === segment.value"
              (change)="value.set(segment.value)"
            />
            {{ segment.label }}
          </label>
        }
      </div>
    </fieldset>
  `,
  styles: `
    :host {
      display: block;
    }
    .bare {
      padding: 0;
    }
    div {
      display: flex;
      gap: 0.125rem;
      padding: 0.125rem;
      border-radius: 0.75rem;
      background: var(--line);
    }
    label {
      flex: 1;
      display: grid;
      place-items: center;
      min-block-size: 2.75rem;
      padding-inline: var(--segment-padding, 1rem);
      border-radius: 0.625rem;
      cursor: pointer;
    }
    label:has(:checked) {
      background: var(--raised);
      font-weight: 600;
    }
    label:has(:focus-visible) {
      outline: 2px solid var(--ember);
    }
    input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  `,
})
export class Segments<T> {
  readonly name = input.required<string>();
  readonly legend = input.required<string>();
  readonly hidesLegend = input(false);
  readonly segments = input.required<readonly Segment<T>[]>();
  readonly value = model.required<T>();
}
