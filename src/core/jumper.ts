import PARTS from './figureParts.json';

/**
 * The character on his feet. The closing scene has him on his knees; here the same drawing is cut
 * at the knees as well, so that he can stand, crouch, leap and dive. Facing left, like the artwork.
 *
 * All angles are in degrees. Limbs hang straight down at 0 and swing forward, to the left, as they
 * grow. Knees and elbows are 0 when straight; a knee bends back, an elbow bends forward.
 */
export const STAND = {
  /** Upper body, forward. */ lean: 0, /** Chin down. */ head: 0, /** 1 looks ahead, -1 over his shoulder. */ face: 1,
  /** The near arm. */ arm: -6, elbow: 22, /** The far one, with the watch. */ watchArm: -14, watchElbow: 14,
  thigh: 7, knee: 5, backThigh: -7, backKnee: 4
};
export type Pose = typeof STAND;

type Point = readonly [number, number];
type Outline = readonly Point[];
const WHITE = '#fffaf0', TROUSERS = '#0b0b0f';
const box = (part: keyof typeof PARTS.parts): Outline => { const [x, y, w, h] = PARTS.parts[part].ink; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; };
/** Cut from the sheet: the outline, the joint each piece turns around, and its angle on the sheet. */
const CUTS = {
  torso: { shape: box('torso'), at: [440, 250], turn: 21 },
  head: { shape: box('head'), at: [1262, 436], turn: 6 },
  arm: { shape: box('frontUpper'), at: [644, 594], turn: -90 },
  fore: { shape: box('frontFore'), at: [1362, 581], turn: -90 },
  watchArm: { shape: box('backUpper'), at: [378, 592], turn: 90 },
  watchFore: { shape: box('backFore'), at: [874, 581], turn: 90 },
  thigh: { shape: [[112, 331], [254, 315], [268, 336], [274, 362], [269, 388], [258, 409], [220, 414], [152, 412], [112, 398], [102, 380], [98, 370], [56, 368], [61, 346]], at: [240, 362], turn: -90 },
  shin: { shape: [[34, 372], [70, 363], [104, 369], [113, 412], [104, 478], [113, 492], [108, 508], [113, 533], [101, 544], [0, 551], [0, 518], [30, 516], [44, 500], [45, 490], [32, 412]], at: [72, 386], turn: 0 }
} satisfies Record<string, { shape: Outline; at: Point; turn: number }>;
type Piece = keyof typeof CUTS;

const THIGH = 168, FOOT = 160, UPPER_ARM = 112, UPPER_WATCH_ARM = 130;
/** From the hip joint, with the upper body upright. */
const NECK: Point = [-3, -204], SHOULDER: Point = [-74, -172], WATCH_SHOULDER: Point = [66, -172];
/** His height on the sheet, from the soles to his hair. */
export const TALL = 676;
const rad = Math.PI / 180;
const turned = ([x, y]: Point, degrees: number): [number, number] => { const c = Math.cos(degrees * rad), s = Math.sin(degrees * rad); return [x * c - y * s, x * s + y * c]; };

/** How far the soles are below the hip. */
export const standing = (p: Pose) => Math.max(...([[p.thigh, p.knee], [p.backThigh, p.backKnee]] as const).map(([thigh, knee]) => {
  const shin = (thigh - knee) * rad;
  return Math.cos(thigh * rad) * THIGH + Math.max(Math.cos(shin) * FOOT, Math.cos(shin) * FOOT - Math.sin(shin) * 66, Math.cos(shin) * FOOT + Math.sin(shin) * 34);
}));

export async function createJumper() {
  const sheet = new Image();
  sheet.src = './contact/figure.webp';
  await sheet.decode();
  const pieces = {} as Record<Piece, { ink: HTMLCanvasElement; edge: HTMLCanvasElement; x: number; y: number }>;
  const EDGE = 9;
  for (const name of Object.keys(CUTS) as Piece[]) {
    const { shape, at } = CUTS[name] as { shape: Outline; at: Point };
    const xs = shape.map((p) => p[0]), ys = shape.map((p) => p[1]);
    const left = Math.min(...xs) - EDGE, top = Math.min(...ys) - EDGE;
    const canvas = () => Object.assign(document.createElement('canvas'), { width: Math.max(...xs) - left + EDGE, height: Math.max(...ys) - top + EDGE });
    const ink = canvas(), edge = canvas(), i = ink.getContext('2d')!, e = edge.getContext('2d')!;
    i.beginPath(); shape.forEach(([x, y]) => i.lineTo(x - left, y - top)); i.clip();
    i.drawImage(sheet, -left, -top);
    // The white rim of a sticker, so that he stands out on every page.
    for (let n = 0; n < 20; n++) e.drawImage(ink, Math.cos(n / 20 * Math.PI * 2) * (EDGE - 1), Math.sin(n / 20 * Math.PI * 2) * (EDGE - 1));
    e.globalCompositeOperation = 'source-in'; e.fillStyle = WHITE; e.fillRect(0, 0, edge.width, edge.height);
    pieces[name] = { ink, edge, x: left - at[0], y: top - at[1] };
  }

  /** Draws him with his hip at the origin of `c`, one sheet pixel to a unit. */
  return (c: CanvasRenderingContext2D, p: Pose) => {
    for (const layer of ['edge', 'ink'] as const) {
      const put = (name: Piece, [x, y]: Point, angle: number, flip = 1) => {
        const piece = pieces[name];
        c.save(); c.translate(x, y); c.scale(flip, 1); c.rotate((angle + CUTS[name].turn) * rad); c.drawImage(piece[layer], piece.x, piece.y); c.restore();
      };
      const joint = ([x, y]: Point, radius: number) => { c.beginPath(); c.arc(x, y, radius + (layer === 'edge' ? EDGE - 1 : 0), 0, Math.PI * 2); c.fillStyle = layer === 'edge' ? WHITE : TROUSERS; c.fill(); };
      const leg = (hip: Point, thigh: number, bend: number) => {
        const [x, y] = turned([0, THIGH], thigh), knee: Point = [hip[0] + x, hip[1] + y];
        joint(hip, 44); joint(knee, 35); put('thigh', hip, thigh); put('shin', knee, thigh - bend);
      };
      const arm = (upper: Piece, fore: Piece, from: Point, length: number, swing: number, bend: number) => {
        const shoulder = turned(from, -p.lean), [x, y] = turned([0, length], swing);
        put(fore, [shoulder[0] + x, shoulder[1] + y], swing + bend); put(upper, shoulder, swing);
      };
      arm('watchArm', 'watchFore', WATCH_SHOULDER, UPPER_WATCH_ARM, p.watchArm, p.watchElbow);
      leg([26, 0], p.backThigh, p.backKnee); leg([-24, 0], p.thigh, p.knee);
      arm('arm', 'fore', SHOULDER, UPPER_ARM, p.arm, p.elbow);
      put('torso', [0, 0], -p.lean);
      put('head', turned(NECK, -p.lean), -p.head * p.face, Math.abs(p.face) < 0.08 ? 0.08 : p.face);
    }
  };
}
