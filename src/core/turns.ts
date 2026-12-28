/**
 * Sets things up one after the other, in the order they were asked for, each in a turn of its own. All at once they would hold
 * up the page for a good part of a second on a phone; like this the browser can draw and listen in between.
 */
const line: (() => void)[] = [], { port1: bell, port2: ring } = new MessageChannel();
bell.onmessage = () => { const job = line.shift(); if (line.length) ring.postMessage(0); job?.(); };

/** `setUp` may return a function that takes everything down again. What comes back here does that too, or calls it off if it was not its turn yet. */
export function inTurn(setUp: () => void | (() => void)) {
  let off = false, down: void | (() => void);
  if (line.push(() => { if (!off) down = setUp(); }) === 1) ring.postMessage(0);
  return () => { off = true; down?.(); };
}
