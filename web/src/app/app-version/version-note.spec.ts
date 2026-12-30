import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { version } from '../../../../package.json';
import { VersionNote } from './version-note';

it('marks the version of a development server', async () => {
  TestBed.configureTestingModule({
    imports: [VersionNote, TranslocoTestingModule.forRoot({ langs: { en: {} } })],
  });
  const note = TestBed.createComponent(VersionNote);
  await note.whenStable();
  expect((note.nativeElement as HTMLElement).textContent?.trim()).toBe(
    `Liederfunke ${version}-dev`,
  );
});
