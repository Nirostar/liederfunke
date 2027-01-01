import type { TuneObject } from 'abcjs';
import { NotePlace, notePlacesOf } from '../common/music/sung-words';

interface DrawnElement {
  readonly type: string;
  readonly abcelem: { readonly startChar?: number };
}

/** An entry of the array from which abcjs calculates when each note is shown. */
interface TimedElement {
  readonly elem: DrawnElement;
}

/** The type definitions of abcjs leave out this method. */
interface TimedTune {
  makeVoicesArray(): TimedElement[][];
}

/** Shows every pass of a repeat. Without this, abcjs plays three passes but shows only two. */
export function showEveryPass(tune: TuneObject): void {
  const timed = tune as unknown as TimedTune;
  const places = notePlacesOf(tune);
  const makeVoicesArray = timed.makeVoicesArray.bind(tune);
  timed.makeVoicesArray = () =>
    makeVoicesArray().map((voice) =>
      inPlayedOrder(voice, ({ elem }) => places.get(elem.abcelem.startChar ?? -1)).map(
        withoutRepeatSign,
      ),
    );
}

/** Repeats the elements of each section for all its passes. Elements without a place follow the note before them. */
export function inPlayedOrder<T>(
  elements: readonly T[],
  placeOf: (element: T) => NotePlace | undefined,
): T[] {
  let place = elements.map(placeOf).find((found) => found !== undefined);
  if (!place) return [...elements];
  const sections: { element: T; passes: readonly number[] }[][] = [];
  for (const element of elements) {
    place = placeOf(element) ?? place;
    (sections[place.section] ??= []).push({ element, passes: place.passes });
  }
  return sections.flatMap((section) => {
    const passCount = 1 + Math.max(...section.flatMap(({ passes }) => passes));
    return Array.from({ length: passCount }, (_, pass) =>
      section.filter(({ passes }) => passes.includes(pass)).map(({ element }) => element),
    ).flat();
  });
}

function withoutRepeatSign(timed: TimedElement): TimedElement {
  const { elem } = timed;
  if (elem.type !== 'bar') return timed;
  const abcelem = { ...elem.abcelem, type: 'bar_thin', startEnding: undefined };
  return { ...timed, elem: Object.create(elem, { abcelem: { value: abcelem } }) as DrawnElement };
}
