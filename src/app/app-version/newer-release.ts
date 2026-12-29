import { Service, signal } from '@angular/core';

/** The server knows whether there is a newer version. The phone does not ask anybody else. */
@Service()
export class NewerRelease {
  readonly version = signal<string | null>(null);

  async check(): Promise<void> {
    try {
      const response = await fetch('newer-release.json');
      if (response.ok) this.version.set((await response.json()).version);
    } catch {
      // Without a connection there is nothing to say.
    }
  }
}
