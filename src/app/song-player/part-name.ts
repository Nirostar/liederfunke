import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Player } from './player';

/** Names the part of the song that the player has reached. */
@Component({
  selector: 'app-part-name',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (player.isPrelude()) {
      {{ 'player.prelude' | transloco }}
    } @else if (player.isRefrain()) {
      {{ 'song.refrain' | transloco }}
    } @else if (player.verseCount() > 1) {
      {{ 'player.verse' | transloco: { current: player.verse() + 1, total: player.verseCount() } }}
    }
  `,
})
export class PartName {
  protected readonly player = inject(Player);
}
