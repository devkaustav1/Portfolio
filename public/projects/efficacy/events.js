/* Sample events. Colours: paper, ink. Art: a small drawing for every club. */
const CLUBS = {
  dev: { name: 'Developer Club', about: 'Build things that people on campus use. Every second Friday, no experience needed.', c: '#8c7dff', i: '#140f33', art: 'grid', people: 312 },
  music: { name: 'Music Society', about: 'Two practice rooms, one amphitheatre, and an open stage each month.', c: '#ff6a45', i: '#33100a', art: 'wave', people: 486 },
  robo: { name: 'Robotics Club', about: 'Arms, rovers and very small football players. The workshop is open after five.', c: '#ffd23e', i: '#2e2300', art: 'gear', people: 204 },
  film: { name: 'Film Club', about: 'One film a week, on a big screen, with a talk after it.', c: '#10231c', i: '#d8f5b0', art: 'reel', people: 391 },
  art: { name: 'Fine Arts Club', about: 'Clay, ink and paint. Bring a shirt you do not like.', c: '#ff9ec4', i: '#3a0a22', art: 'petal', people: 158 },
  sky: { name: 'Astronomy Club', about: 'Meets on the library roof when the sky is clear.', c: '#8fd3ff', i: '#062436', art: 'moon', people: 127 }
};
const EVENTS = [
  { id: 'clay', club: 'art', name: 'Clay hour', day: 0, from: 16, to: 17.5, at: 'Art studio', seats: 24, left: 5, text: 'Two wheels, one teacher and a lot of clay. You take home what survives the kiln.' },
  { id: 'robo', club: 'robo', name: 'Robo soccer', day: 0, from: 17, to: 19, at: 'Sports complex', seats: 160, left: 48, text: 'Eight teams of three robots each. The referee is a camera, and it is never wrong.' },
  { id: 'mic', club: 'music', name: 'Open mic', day: 0, from: 18.5, to: 20.5, at: 'Amphitheatre', seats: 120, left: 36, text: 'Ten slots, five minutes each. Sing, read, or bring something nobody expects.' },
  { id: 'kotlin', club: 'dev', name: 'Kotlin night', day: 0, from: 19.5, to: 21.5, at: 'CS lab 2', seats: 60, left: 12, text: 'Make your first Android app in two hours. Bring a laptop. We bring the chai.' },
  { id: 'film', club: 'film', name: 'Aparajito', day: 0, from: 21, to: 23, at: 'Auditorium', seats: 300, left: 141, text: 'Satyajit Ray, 1956. A talk about the restoration follows the film.' },
  { id: 'moon', club: 'sky', name: 'Moon watch', day: 1, from: 22.5, to: 24, at: 'Library roof', seats: 40, left: 9, text: 'Three telescopes and a clear forecast. Wear something warm.' },
  { id: 'jam', club: 'music', name: 'Drum circle', day: 1, from: 17, to: 18.5, at: 'North lawn', seats: 50, left: 22, text: 'Drums are provided. Rhythm is optional.' },
  { id: 'hack', club: 'dev', name: 'Bug hunt', day: 2, from: 15, to: 18, at: 'CS lab 1', seats: 80, left: 31, text: 'Find real bugs in the college website. The longest list wins.' },
  { id: 'ink', club: 'art', name: 'Ink walk', day: 3, from: 7, to: 9, at: 'Main gate', seats: 30, left: 14, text: 'Draw the campus before it wakes up.' }
];
const DAYS = [['Fri', 12], ['Sat', 13], ['Sun', 14], ['Mon', 15], ['Tue', 16], ['Wed', 17]];
const time = (h) => `${Math.floor(h) % 24}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
const ART = {
  grid: Array.from({ length: 16 }, (_, i) => `<rect x="${i % 4 * 26}" y="${(i / 4 | 0) * 26}" width="20" height="20" rx="${[0, 10, 4][i * 7 % 3]}"/>`).join(''),
  wave: Array.from({ length: 9 }, (_, i) => { const h = [28, 56, 90, 64, 100, 72, 44, 82, 34][i]; return `<rect x="${i * 12}" y="${50 - h / 2}" width="7" height="${h}" rx="3.5"/>`; }).join(''),
  gear: Array.from({ length: 10 }, (_, i) => `<rect x="43" y="-2" width="14" height="24" rx="3" transform="rotate(${i * 36} 50 50)"/>`).join('') + '<path fill-rule="evenodd" d="M50 14a36 36 0 1 0 0 72 36 36 0 0 0 0-72Zm0 20a16 16 0 1 1 0 32 16 16 0 0 1 0-32Z"/>',
  reel: '<path fill-rule="evenodd" d="M50 0a50 50 0 1 0 0 100A50 50 0 0 0 50 0Zm0 12a13 13 0 1 1 0 26 13 13 0 0 1 0-26Zm0 50a13 13 0 1 1 0 26 13 13 0 0 1 0-26ZM25 37a13 13 0 1 1 0 26 13 13 0 0 1 0-26Zm50 0a13 13 0 1 1 0 26 13 13 0 0 1 0-26Z"/>',
  petal: Array.from({ length: 8 }, (_, i) => `<ellipse cx="50" cy="22" rx="11" ry="23" transform="rotate(${i * 45} 50 50)"/>`).join(''),
  moon: '<path d="M62 2a50 50 0 1 0 36 66A42 42 0 0 1 62 2Z"/><circle cx="84" cy="24" r="6"/><circle cx="70" cy="42" r="3"/>'
};
const drawing = (club) => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true">${ART[CLUBS[club].art]}</svg>`;
