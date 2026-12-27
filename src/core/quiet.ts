/**
 * Runs `jobs` one at a time, each in a moment when the page stands still and is at least `from` pixels down. For what
 * would make a movement stutter, and can wait. Returns a function that calls it off.
 */
export function whenQuiet(from: () => number, jobs: (() => void)[]) {
  let moved = performance.now(), timer = 0;
  const stir = () => { moved = performance.now(); }, stop = () => { clearTimeout(timer); removeEventListener('scroll', stir); };
  const look = () => {
    if (!document.hidden && scrollY >= from() && performance.now() - moved > 250) jobs.shift()?.();
    if (jobs.length) timer = window.setTimeout(look, 200); else stop();
  };
  addEventListener('scroll', stir, { passive: true }); timer = window.setTimeout(look, 400);
  return stop;
}
