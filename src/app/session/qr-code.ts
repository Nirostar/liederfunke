import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import qrcode from 'qrcode-generator';

/** Free space that scanners need around the code, in modules. */
const MARGIN = 4;

/** Always dark on light, because many scanners cannot read the opposite. */
@Component({
  selector: 'app-qr-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      role="img"
      [attr.aria-label]="label()"
      [attr.viewBox]="code().viewBox"
      shape-rendering="crispEdges"
    >
      <path [attr.d]="code().path" />
    </svg>
  `,
  styles: `
    svg {
      display: block;
      inline-size: min(100%, 17rem);
      margin-inline: auto;
      border-radius: 0.75rem;
      background: white;
      fill: black;
    }
  `,
})
export class QrCode {
  readonly text = input.required<string>();
  readonly label = input.required<string>();

  protected readonly code = computed(() => {
    const code = qrcode(0, 'M');
    code.addData(this.text());
    code.make();
    const size = code.getModuleCount();
    let path = '';
    for (let row = 0; row < size; row++)
      for (let column = 0; column < size; column++)
        if (code.isDark(row, column)) path += `M${column} ${row}h1v1h-1z`;
    const width = size + 2 * MARGIN;
    return { path, viewBox: `${-MARGIN} ${-MARGIN} ${width} ${width}` };
  });
}
