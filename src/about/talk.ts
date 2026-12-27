/** What he has to say about it. Short, and never the same twice in a row. */
export const LINES = {
  kick: ['Swipe the ball. Bend it.', 'Go on. I’m ready.', 'I know which corner.', 'Is that your run-up?', 'My specs see everything.', 'Take your time. I get paid monthly.', 'Left? You look like a left.'],
  goal: ['The sun was in my eyes.', 'VAR! VAR!', 'I let you have that.', 'My specs fogged up.', 'Offside. Surely.', 'Okay, that was nice.'],
  bent: ['It TURNED?!', 'That broke physics.', 'Who bends it like that?'],
  saved: ['SIUUUU!', 'Hala Madrid!', 'Not on my turf.', 'Saved. Like a good file.', 'Next, please.', 'Too easy.'],
  post: ['Thank you, post.', 'My twelfth man.', 'I had that covered.'], wide: ['Somebody fetch that.', 'That is in orbit.', 'Wrong stadium?'],
  won: ['Fine. You are hired.', 'Teach me that.'], lost: ['Hala Madrid!', 'Same time tomorrow?'],
  pong: ['Flick up. Smash it.', 'I also do backhands.', 'Eye on the ball.', 'You blinked.', 'Warm-up is over, right?', 'My lunch break is long.'],
  point: ['Lucky net.', 'I was tying my shoes.', 'Hmm. Noted.', 'Again. Again!'], mine: ['Ping. And pong.', 'Too slow!', 'Read you like a sheet.', 'And that is the backhand.'],
  smash: ['I have a family!', 'OUCH.', 'Easy, champ!', 'The table felt that.'], spun: ['Is that legal?', 'Spin! Rude.', 'It curved?!'], rally: ['Somebody stop us!', 'I could do this all day.', 'Are you still here?'],
  stack: ['Drop it. I dare you.', 'Bit to the left.', 'I would label that.', 'Fragile means fragile.', 'Nice and steady.', 'I plan these for a living.'],
  tidy: ['Ooh. Tidy.', 'Chef’s kiss.', 'Perfect fit!'], cut: ['That was somebody’s lamp.', 'We ship that part too?', 'Oops. Returns.'], miss: ['Who signs for that?', 'I saw nothing.', 'And I am safe. For now.'],
  before5: ['Please stop at four.'], before10: ['Is that a shadow?', 'Ten? Why ten?'], before15: ['What is in the blue box?'], before20: ['Let us not do twenty.', 'I hear a crane.'], before25: ['Do you smell gunpowder?'], before30: ['29 is a lovely number.', 'We can talk about this!'],
  after5: ['It suits me, no?'], after10: ['I feel two-dimensional.'], after15: ['I saw my house!'], after20: ['It said FRAGILE.'], after25: ['Lovely view up there.'], after30: ['Worth it.'],
  dizzy: ['Which one is the ball?'], free: ['Do not do that.', 'My hair!']
} as const;
export type Topic = keyof typeof LINES;

export function createTalk(host: HTMLElement, sound: () => void) {
  const box = document.createElement('b'); box.className = 'about-says'; box.setAttribute('aria-hidden', 'true'); host.append(box); let until = 0, quiet = 0, clock = 0, said = '', half = 0;
  return {
    /** `first`: the line that tells how it is played. `sure`: this has to be said. Otherwise only now and then, and never while he is still talking. */
    say(topic: Topic, sure = false, odds = .5, first = false) {
      if (!sure && (clock < quiet || Math.random() > odds)) return; const all = LINES[topic].filter((o) => o !== said), text = (first ? LINES[topic][0] : all[Math.floor(Math.random() * all.length)]) || LINES[topic][0]; said = text;
      box.textContent = text; half = box.offsetWidth; until = clock + 1.3 + text.length * .045; quiet = until + 1.6 + Math.random() * 2.4; box.classList.add('is-said'); sound();
    },
    hush() { if (until) { until = 0; box.classList.remove('is-said'); } }, get talks() { return until > 0; },
    step(dt: number, x: number, y: number, W: number) {
      clock += dt; if (!until) return; if (clock > until) { until = 0; box.classList.remove('is-said'); return; }
      const left = x + half + 12 > W; box.classList.toggle('is-left', left); box.style.translate = `${(left ? Math.max(12, x - half) : x).toFixed(1)}px ${y.toFixed(1)}px`;
    },
    end() { box.remove(); }
  };
}
