/** Everything in assets/audio is there twice: as Opus, which is half the size, and as MP3 for browsers that cannot read that. */
let kind = document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3';
const files = new Map<string, Promise<ArrayBuffer>>();

/** Fetches a file once, behind everything else that is loading. */
export function fetchAudio(name: string) {
  let bytes = files.get(name);
  if (!bytes) {
    bytes = fetch(`./assets/audio/${name}.${kind}`, { priority: 'low' } as RequestInit).then((answer) => { if (!answer.ok) throw new Error(`${name} ${answer.status}`); return answer.arrayBuffer(); });
    files.set(name, bytes); bytes.catch(() => files.delete(name));
  }
  return bytes;
}

/** Ready to be played. `rate` below the usual one saves a phone's memory: a minute of music in full takes 26 MB there. */
export async function decodeAudio(ctx: BaseAudioContext, name: string, rate = 0): Promise<AudioBuffer> {
  const tried = kind, bytes = await fetchAudio(name); files.delete(name);
  try {
    if (rate) try { return await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes.slice(0)); } catch { /* This browser only knows its own rate. */ }
    return await ctx.decodeAudioData(bytes);
  } catch (error) {
    if (tried === 'mp3') throw error;
    kind = 'mp3'; files.clear(); return decodeAudio(ctx, name, rate);
  }
}
