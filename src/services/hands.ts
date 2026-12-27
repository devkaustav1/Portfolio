import { effects } from '../core/effects';

/**
 * The visitor's hands in Services. Every demonstration answers the mouse in its own way (serviceArt.js
 * draws that), its pieces can be picked up and thrown, and the page around it notices the mouse too.
 */
const SIZE = 740, HOME = SIZE / 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

interface Piece { x: number; y: number; r: number; vx: number; vy: number }
interface Spot { id: string; x: number; y: number; w: number; h: number }

/** One demonstration's view of the mouse, in the canvas's own 740 × 740 pixels. */
export interface Hand {
  /** 0: the demonstration plays by itself; 1: the visitor leads. */
  near: number;
  x: number; y: number;
  clicks: number;
  /** A spring that rings after a click: multiply a size by it. */
  boing: number;
  /** The piece under the mouse. */
  hot: string;
  sparks: { x: number; y: number; vx: number; vy: number; r: number; age: number; hue: number }[];
  piece(id: string): Piece;
  /** Tells where a piece was drawn. The last one lies on top. */
  put(id: string, x: number, y: number, w: number, h: number): void;
}

export interface Hands { list: Hand[]; busy(): boolean; update(dt: number): void; destroy(): void }

export function createHands(root: HTMLElement, calm: () => boolean): Hands {
  const buttons = Array.from(root.querySelectorAll<HTMLElement>('.services-demo'));
  const mouse = { x: -9999, y: -9999, here: false };
  const stops: (() => void)[] = [];
  const listen = <T extends Event>(target: EventTarget, name: string, run: (event: T) => void) => {
    target.addEventListener(name, run as EventListener, { passive: true }); stops.push(() => target.removeEventListener(name, run as EventListener));
  };

  const hands = buttons.map((button) => {
    const pieces = new Map<string, Piece>();
    let spots: Spot[] = [], drawn: Spot[] = [], over = false, held = '', moved = 0, aimX = HOME, aimY = HOME, rung = 9, grabX = 0, grabY = 0;
    const hand: Hand = {
      near: 0, x: HOME, y: HOME, clicks: 0, boing: 1, hot: '', sparks: [],
      piece(id) { let piece = pieces.get(id); if (!piece) pieces.set(id, piece = { x: 0, y: 0, r: 0, vx: 0, vy: 0 }); return piece; },
      put(id, x, y, w, h) { drawn.push({ id, x, y, w, h }); }
    };
    const aim = (event: PointerEvent | MouseEvent) => {
      const box = button.getBoundingClientRect(); if (!box.width) return;
      aimX = (event.clientX - box.left) / box.width * SIZE; aimY = (event.clientY - box.top) / box.height * SIZE;
    };
    const under = () => { for (let i = spots.length - 1; i >= 0; i--) { const s = spots[i]; if (Math.abs(aimX - s.x) < s.w / 2 && Math.abs(aimY - s.y) < s.h / 2) return s.id; } return ''; };
    const enter = (event: PointerEvent) => { aim(event); if (hand.near < 0.05) { hand.x = aimX; hand.y = aimY; } over = true; };
    listen<PointerEvent>(button, 'pointerenter', (event) => { if (event.pointerType === 'mouse') enter(event); });
    listen<PointerEvent>(button, 'pointerleave', () => { if (!held) over = false; });
    listen<PointerEvent>(button, 'pointerdown', (event) => {
      enter(event); moved = 0;
      // A finger leads sideways; up and down it still scrolls the page.
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      held = under(); if (!held) return;
      button.setPointerCapture(event.pointerId);
      const piece = hand.piece(held); grabX = aimX - piece.x; grabY = aimY - piece.y; effects.pick();
    });
    listen<PointerEvent>(button, 'pointermove', (event) => { const x = aimX, y = aimY; aim(event); moved += Math.hypot(aimX - x, aimY - y); });
    const release = (event: PointerEvent) => {
      if (held && moved > 12) { const piece = hand.piece(held); effects.drop(Math.hypot(piece.vx, piece.vy)); }
      held = '';
      const box = button.getBoundingClientRect();
      if (event.pointerType !== 'mouse' || event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) over = false;
    };
    listen(button, 'pointerup', release); listen(button, 'pointercancel', release);
    listen<MouseEvent>(button, 'click', (event) => {
      // The end of a throw is not a click. The keyboard's click has no place of its own.
      if (event.detail && moved > 12) return;
      if (event.detail) aim(event); else { aimX = HOME; aimY = HOME; }
      hand.clicks++; rung = 0; effects.confetti();
      if (!calm()) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, v = 260 + Math.random() * 380; hand.sparks.push({ x: aimX, y: aimY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 7 + Math.random() * 11, age: 0, hue: i }); }
    });
    return {
      hand, busy: () => over || hand.near > 0.01 || rung < 1.2 || hand.sparks.length > 0,
      update(dt: number) {
        spots = drawn; drawn = [];
        const still = calm();
        hand.near += ((over ? 1 : 0) - hand.near) * (still ? 1 : ease(dt, over ? 9 : 4));
        const k = still ? 1 : ease(dt, 20);
        // Whatever is in the hand stays in it, and the demonstration waits.
        if (!held) { hand.x += (aimX - hand.x) * k; hand.y += (aimY - hand.y) * k; }
        hand.hot = held || (over ? under() : '');
        rung += dt; hand.boing = still ? 1 : 1 + 0.24 * Math.sin(rung * 20) * Math.exp(-rung * 5);
        pieces.forEach((piece, id) => {
          if (id === held) {
            const x = aimX - grabX, y = aimY - grabY;
            piece.vx += ((x - piece.x) / Math.max(dt, 0.008) - piece.vx) * 0.3; piece.vy += ((y - piece.y) / Math.max(dt, 0.008) - piece.vy) * 0.3;
            piece.x = x; piece.y = y;
          } else if (still) { piece.x = piece.y = piece.vx = piece.vy = 0; }
          else for (let i = 0; i < 2; i++) {
            const h = dt / 2;
            piece.vx += (-piece.x * 70 - piece.vx * 6.5) * h; piece.vy += (-piece.y * 70 - piece.vy * 6.5) * h;
            piece.x += piece.vx * h; piece.y += piece.vy * h;
          }
          piece.r += (clamp(piece.vx * 0.00035, -0.5, 0.5) - piece.r) * ease(dt, 12);
        });
        hand.sparks = hand.sparks.filter((s) => { s.age += dt; s.vy += 1100 * dt; s.x += s.vx * dt; s.y += s.vy * dt; return s.age < 0.9; });
      }
    };
  });

  // Client and Kaustav lean over to the mouse, letters give way, and messages can be thrown around.
  interface Loose { el: HTMLElement; kind: 'cursor' | 'title' | 'key' | 'message'; stage: HTMLElement; x: number; y: number; vx: number; vy: number; s: number; rung?: boolean }
  const loose: Loose[] = [];
  const add = (kind: Loose['kind'], selector: string, stage: string) => root.querySelectorAll<HTMLElement>(selector).forEach((el) => loose.push({ el, kind, stage: el.closest<HTMLElement>(stage)!, x: 0, y: 0, vx: 0, vy: 0, s: 0 }));
  add('message', '.services-stage .services-message', '.services-stage'); add('cursor', '.services-stage .services-cursor', '.services-stage');
  add('title', '.services-opening-title em', '.services-board'); add('key', '.services-name-inner h3 em', 'h3');
  let carried: Loose | null = null, holdX = 0, holdY = 0, seconds = 0, alone = 0;
  listen<PointerEvent>(window, 'pointermove', (event) => { mouse.here = event.pointerType === 'mouse'; mouse.x = event.clientX; mouse.y = event.clientY; });
  listen(document.documentElement, 'mouseleave', () => { mouse.here = false; });
  loose.filter((one) => one.kind === 'message').forEach((one) => {
    listen<PointerEvent>(one.el, 'pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      one.el.setPointerCapture(event.pointerId); carried = one; holdX = event.clientX - one.x; holdY = event.clientY - one.y; one.el.classList.add('is-held'); effects.pick();
    });
    const drop = () => { if (carried === one) { carried = null; effects.drop(Math.hypot(one.vx, one.vy)); } one.el.classList.remove('is-held'); };
    listen(one.el, 'pointerup', drop); listen(one.el, 'pointercancel', drop);
  });

  const page = (dt: number) => {
    const still = calm(); seconds += dt; alone = mouse.here || carried ? 0 : alone + dt;
    const floats = (el: HTMLElement, x: number, y: number) => { const far = still ? 0 : 2; el.style.transform = `translate(${(x + Math.sin(seconds * 0.8) * far).toFixed(1)}px, ${(y + Math.cos(seconds * 0.6) * far).toFixed(1)}px)`; };
    // Without a mouse everything has come to rest by now, and nothing has to be measured. On a touch screen that is always so.
    if (alone > 2) { if (!still) loose.forEach(({ el, kind }) => { if (kind === 'cursor') floats(el, 0, 0); }); return; }
    const shown = new Map<HTMLElement, boolean>();
    const seen = (el: HTMLElement) => { let on = shown.get(el); if (on === undefined) shown.set(el, on = getComputedStyle(el).visibility !== 'hidden'); return on; };
    // First read every place, then write: the page is laid out once at most.
    const boxes = loose.map((one) => seen(one.stage) ? one.el.getBoundingClientRect() : null);
    loose.forEach((one, i) => {
      const box = boxes[i]; if (!box) return;
      const { el } = one;
      if (one.kind === 'message') {
        const over = mouse.here && !carried && mouse.x > box.left && mouse.x < box.right && mouse.y > box.top && mouse.y < box.bottom;
        if (carried === one) {
          const x = mouse.x - holdX, y = mouse.y - holdY;
          one.vx += ((x - one.x) / Math.max(dt, 0.008) - one.vx) * 0.3; one.vy += ((y - one.y) / Math.max(dt, 0.008) - one.vy) * 0.3; one.x = x; one.y = y;
        } else if (still) one.x = one.y = one.vx = one.vy = 0;
        else for (let n = 0; n < 2; n++) {
          one.vx += (-one.x * 80 - one.vx * 7.5) * dt / 2; one.vy += (-one.y * 80 - one.vy * 7.5) * dt / 2;
          one.x += one.vx * dt / 2; one.y += one.vy * dt / 2;
        }
        const lean = still ? 0 : clamp(one.vx * 0.012, -14, 14) + (over ? clamp((mouse.x - box.left - box.width / 2) / box.width * 5, -2.5, 2.5) : 0);
        one.s += (lean - one.s) * ease(dt, 12);
        el.style.transform = `translate(${one.x.toFixed(1)}px, ${one.y.toFixed(1)}px) rotate(${one.s.toFixed(2)}deg)`;
        return;
      }
      if (one.kind === 'cursor') {
        const dx = mouse.x - (box.left - one.x), dy = mouse.y - (box.top - one.y), far = Math.hypot(dx, dy);
        const pull = mouse.here && !still && !carried ? Math.max(0, 1 - far / 340) : 0;
        one.x += (dx * pull * 0.45 - one.x) * ease(dt, 7); one.y += (dy * pull * 0.45 - one.y) * ease(dt, 7);
        floats(el, one.x, one.y); return;
      }
      const reach = one.kind === 'title' ? box.height * 0.75 : box.width * 1.6;
      const dx = mouse.x - box.left - box.width / 2, dy = mouse.y - box.top - box.height / 2 - one.y;
      const near = mouse.here && !still ? Math.max(0, 1 - Math.hypot(dx, one.kind === 'title' ? dy * 0.8 : dy) / Math.max(1, reach)) : 0;
      const rung = near > (one.rung ? 0.5 : 0.68); if (rung !== !!one.rung) { one.rung = rung; if (rung) effects.string(i, one.kind === 'key' ? 0.5 : 0.7); }
      if (near < 0.001 && one.s < 0.002) { if (one.s) { one.s = 0; el.style.translate = el.style.rotate = el.style.scale = ''; } return; }
      one.s += (near - one.s) * ease(dt, near > one.s ? 16 : 6);
      if (one.kind === 'key') { el.style.scale = `1 ${(1 - one.s * 0.3).toFixed(3)}`; return; }
      one.y += (-one.s * box.height * 0.13 - one.y) * ease(dt, 14);
      el.style.translate = `0 ${one.y.toFixed(1)}px`; el.style.rotate = `${(-Math.sign(dx) * one.s * 5).toFixed(2)}deg`;
    });
  };

  return {
    list: hands.map((one) => one.hand),
    busy: () => hands.some((one) => one.busy()),
    update(dt) { hands.forEach((one) => one.update(dt)); page(dt); },
    destroy() { stops.forEach((stop) => stop()); loose.forEach(({ el }) => { el.style.translate = el.style.rotate = el.style.scale = ''; if (el.matches('.services-message, .services-cursor')) el.style.transform = ''; }); }
  };
}
