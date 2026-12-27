// Where things stand in the last picture of the port film, as shares of its width and height. Measured in the frames.
export const RIG = {
  wide: { ratio: 16 / 9, ax: .85, gap: .495, edge: .585, road: .5056, lane: .5728, thick: .0018, phase: .2974, period: .2856, dash: .1588, metre: 1.0473 / 33, speed: .89, box: [.2032, .36, .5764, .5011], rim: .0083, wheels: [[.2401, .5366], [.2796, .5366], [.3198, .5366], [.5478, .5357], [.6571, .5351]] },
  tall: { ratio: 9 / 16, ax: .5, gap: .08, edge: .513, road: .4738, lane: .5061, thick: .0009, phase: .2837, period: .4363, dash: .2424, metre: 1.0473 / 21.6, speed: .89, box: [.1354, .4034, .7056, .4715], rim: .0121, wheels: [[.1919, .4888], [.2519, .4888], [.313, .4888], [.6613, .4882], [.8286, .4881]] },
};
// The first picture: which part a narrow window shows, the height of the water, the middle of the depth marks, and the boxes on top. From film/ship.py --where.
export const HERO = {
  wide: { ax: 0.1, ay: 0.45, sea: 0.82437, bow: .5, boxes: [[0.4866, 0.184, 0.7071, 0.2712], [0.2603, 0.1062, 0.4808, 0.1934], [0.0339, 0.184, 0.2545, 0.2712]] },
  tall: { ax: .12, ay: 0.7, sea: 0.86569, bow: .42, boxes: [[0.1211, 0.3105, 0.5622, 0.3694], [-0.3316, 0.2613, 0.1095, 0.3202], [-0.7842, 0.3105, -0.3432, 0.3694]] },
};
