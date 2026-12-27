import { signal, WritableSignal } from '@angular/core';

const PREFIX = 'liederfunke.';

/** A signal that keeps its value between visits. Values that fail the check are replaced by the default. */
export function storedSignal<T>(
  name: string,
  defaultValue: T,
  isValid: (value: unknown) => boolean,
): WritableSignal<T> {
  const stored = signal(read(name, defaultValue, isValid));
  const set = stored.set;
  stored.set = (value) => {
    set(value);
    write(name, value);
  };
  stored.update = (change) => stored.set(change(stored()));
  return stored;
}

function read<T>(name: string, defaultValue: T, isValid: (value: unknown) => boolean): T {
  try {
    const text = localStorage.getItem(PREFIX + name);
    if (text === null) return defaultValue;
    const value: unknown = JSON.parse(text);
    return isValid(value) ? (value as T) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function write(name: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch (error) {
    console.warn(`The setting "${name}" lasts only until the app is closed`, error);
  }
}
