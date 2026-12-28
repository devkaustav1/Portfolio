// The invented company's boxes, places and prices. The check digit is the real one (ISO 6346).
const VALUE = (c) => { if (/\d/.test(c)) return +c; let v = 10; for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { if (v % 11 === 0) v++; if (l === c) return v; v++; } return 0; };
/** The last digit of a box number, worked out from the ten characters before it. */
export const digit = (ten) => [...ten].reduce((s, c, i) => s + VALUE(c) * 2 ** i, 0) % 11 % 10;
export const clean = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
export const pretty = (s) => [s.slice(0, 4), s.slice(4, 10), s.slice(10)].filter(Boolean).join(' ');
/** What is wrong with a number, or nothing. */
export function fault(s) {
  if (!s) return 'Eleven characters, printed on the door.'; const head = s.slice(0, 4);
  if (/\d/.test(head)) return 'It starts with four letters.'; if (s.length < 4) return 'Four letters first.'; if (!/[UJZ]$/.test(head)) return 'The fourth letter is U, J or Z.'; if (/[A-Z]/.test(s.slice(4))) return 'Only digits after the letters.';
  if (s.length < 10) return `${10 - s.length} more digit${s.length === 9 ? '' : 's'}, then the one in the frame.`; if (s.length < 11) return 'Now the digit in the frame.'; const right = digit(s.slice(0, 10)); return +s[10] === right ? '' : `That digit does not add up. Check for a typo.`;
}
const number = (ten) => ten + digit(ten);
export const BOXES = [
  { id: number('NAOU204816'), what: 'Ceramic tiles', from: 'Mundra', to: 'Eindhoven', state: 'On the road', tone: 'go', say: 'Past Breda. One hour out.', at: 3.55, due: 'Today, 16:20', who: 'Meera', kg: 26740, log: [['Sea', '14 May, 06:10', 'Left Mundra'], ['Port', '8 June, 14:35', 'Landed at Rotterdam'], ['Customs', '9 June, 11:02', 'Cleared, papers were ready'], ['Road', '11 June, 13:45', 'On the truck, sealed'], ['Door', 'Today, 16:20', 'Eindhoven, gate 2']] },
  { id: number('NAOU517302'), what: 'Bicycle frames', from: 'Nhava Sheva', to: 'Berlin', state: 'Held', tone: 'stop', say: 'Customs asks for one paper: the packing list.', at: 2, due: '15 June, was 13 June', who: 'Arjun', kg: 11200, fix: ['Send the packing list', 'Sent. Back in line, 15 June still holds.'], log: [['Sea', '14 May, 21:40', 'Left Nhava Sheva'], ['Port', '10 June, 05:15', 'Landed at Hamburg'], ['Customs', '11 June, 09:30', 'Waiting for the packing list'], ['Road', '13 June', 'Truck is booked'], ['Door', '15 June', 'Berlin, dock 4']] },
  { id: number('NAOU880145'), what: 'Assam tea', from: 'Kolkata', to: 'London', state: 'Delivered', tone: 'done', say: 'Signed for at 10:12. Nothing broken.', at: 4, due: '10 June, 10:12', who: 'Meera', kg: 4300, log: [['Sea', '1 May, 19:00', 'Left Kolkata'], ['Port', '5 June, 07:30', 'Landed at Felixstowe'], ['Customs', '6 June, 09:20', 'Cleared, papers were ready'], ['Road', '10 June, 07:05', 'On the truck, sealed'], ['Door', '10 June, 10:12', 'Signed for']] },
];
export const find = (id) => BOXES.find((b) => b.id === id);
/** The network, drawn as a line plan and not as a map: name, where on the plan, and on which side of the water it lies; and where its name goes if a line is in the way. */
export const STOPS = { mundra: ['Mundra', 840, 160, 'india', 'right'], nhava: ['Nhava Sheva', 840, 330, 'india', 'right'], chennai: ['Chennai', 840, 500, 'india', 'right'], kolkata: ['Kolkata', 970, 630, 'india'], felixstowe: ['Felixstowe', 90, 160, 'abroad'], hamburg: ['Hamburg', 400, 90, 'abroad'], rotterdam: ['Rotterdam', 250, 250, 'abroad', 'left'], genoa: ['Genoa', 330, 440, 'abroad'], jeddah: ['Jeddah', 540, 560, 'abroad'], jebel: ['Jebel Ali', 620, 250, 'abroad'] };
/** The way by sea between two ports, in kilometres, rounded. Samples. */
export const ROADS = [['felixstowe', 'rotterdam', 220], ['rotterdam', 'hamburg', 570], ['rotterdam', 'genoa', 4150], ['rotterdam', 'jeddah', 7450], ['genoa', 'jeddah', 4000], ['jeddah', 'nhava', 4350], ['jeddah', 'chennai', 6100], ['jebel', 'mundra', 1750], ['jebel', 'nhava', 2200], ['mundra', 'nhava', 800], ['nhava', 'chennai', 2900], ['chennai', 'kolkata', 1430]];
export function way(a, b) {
  const far = { [a]: 0 }, via = {}, left = new Set(Object.keys(STOPS)); while (left.size) { const n = [...left].sort((x, y) => (far[x] ?? 1e9) - (far[y] ?? 1e9))[0]; if (n === b || far[n] === undefined) break; left.delete(n); for (const [x, y, km] of ROADS) { const o = x === n ? y : y === n ? x : 0; if (o && far[n] + km < (far[o] ?? 1e9)) { far[o] = far[n] + km; via[o] = n; } } }
  const path = [b]; while (path[0] !== a && via[path[0]]) path.unshift(via[path[0]]); return { path, km: far[b] || 0, days: Math.max(1, Math.ceil((far[b] || 0) / 480)) };
}
export const bend = (p, q) => { const [, x, y] = STOPS[p], [, X, Y] = STOPS[q], dx = X - x, dy = Y - y, d = Math.min(Math.abs(dx), Math.abs(dy)); return Math.abs(dx) > Math.abs(dy) ? `L${x + Math.sign(dx) * (Math.abs(dx) - d) / 2} ${y}L${X - Math.sign(dx) * (Math.abs(dx) - d) / 2} ${Y}L${X} ${Y}` : `L${x} ${y + Math.sign(dy) * (Math.abs(dy) - d) / 2}L${X} ${Y - Math.sign(dy) * (Math.abs(dy) - d) / 2}L${X} ${Y}`; };
export const draw = (path) => path.map((n, i) => i ? bend(path[i - 1], n) : `M${STOPS[n][1]} ${STOPS[n][2]}`).join('');
/** A sample price: a start, the way by sea, the weight, and the kind of box. */
export const TYPES = [['Shared', 0, 9, 5000, .5], ['20 ft', 6.06, 28, 21700, 1], ['40 ft', 12.19, 57, 26700, 1.55]];
export const rupee = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const price = (km, type, kg) => Math.round((16000 + km * 8.4 * TYPES[type][4] + kg * 1.1) / 100) * 100;
