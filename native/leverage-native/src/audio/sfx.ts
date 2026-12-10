// Plays the pre-recorded sounds (assets/audio/sfx) and the music (assets/audio/music), plus haptics.
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { SFX_FILES, MUSIC_FILES } from './manifest.generated';

/** Some clips only play their opening (party: first 0.55s, before the coin click). */
const CUT: Record<string, number> = { party: 550 };
let on = true, music = true, vol = .8, bed: AudioPlayer | null = null;
const pool: Record<string, AudioPlayer> = {};

export function configure(o: { sound: boolean; music: boolean; volume: number }) {
  on = o.sound; vol = o.volume;
  if (o.music !== music) { music = o.music; if (music) startMusic(); else stopMusic(); }
  if (bed) bed.volume = vol * .35;
}
export async function initAudio() { try { await setAudioModeAsync({ playsInSilentMode: false }); } catch {} }

export function sfx(name: string, gain = 1) {
  if (!on || !SFX_FILES[name]) return;
  try {
    let p = pool[name];
    if (!p) p = pool[name] = createAudioPlayer(SFX_FILES[name]);
    p.volume = Math.min(1, vol * gain); p.seekTo(0); p.play();
    if (CUT[name]) setTimeout(() => { try { p.pause(); } catch {} }, CUT[name]);
  } catch {}
}
export function playIntro() { if (on) try { const p = createAudioPlayer(MUSIC_FILES.intro); p.volume = vol; p.play(); } catch {} }
export function startMusic() {
  if (!music) return;
  try { if (!bed) { bed = createAudioPlayer(MUSIC_FILES.ambient); bed.loop = true; } bed.volume = vol * .35; bed.play(); } catch {}
}
export function stopMusic() { try { bed?.pause(); } catch {} }

export const buzz = {
  tap: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  ok: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warn: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
  heavy: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}),
};
/** The onboarding mute button (sfx.js .snd-mute): flips all sound; turning it back on plays "soundOn". */
export function toggleMute(): boolean { on = !on; if (on) sfx('soundOn'); return !on; }
export function isMuted() { return !on; }
