import { Audio } from 'expo-av';

export type SoundEffectName = 'tap' | 'success' | 'xp' | 'levelUp' | 'alert' | 'error';

const SAMPLE_RATE = 22050;

function encodeBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += chars[(triplet >> 18) & 63];
    out += chars[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? chars[(triplet >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? chars[triplet & 63] : '=';
  }
  return out;
}

interface ToneSegment {
  freq: number;
  durationSec: number;
  volume?: number;
}

function buildWavDataUri(segments: ToneSegment[]): string {
  const totalSamples = segments.reduce((sum, s) => sum + Math.floor(s.durationSec * SAMPLE_RATE), 0);
  const dataSize = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let sampleIdx = 0;
  for (const seg of segments) {
    const count = Math.floor(seg.durationSec * SAMPLE_RATE);
    const vol = seg.volume ?? 0.28;
    for (let i = 0; i < count; i++) {
      const t = i / SAMPLE_RATE;
      // Fast exponential decay envelope for crisp micro-interaction feel
      const env = Math.min(1, i / 80) * Math.exp(-4.5 * (i / count));
      const wave = seg.freq > 0 ? Math.sin(2 * Math.PI * seg.freq * t) : 0;
      const pcm = Math.max(-1, Math.min(1, wave * vol * env));
      view.setInt16(44 + sampleIdx * 2, Math.round(pcm * 32767), true);
      sampleIdx++;
    }
  }

  return `data:audio/wav;base64,${encodeBase64(new Uint8Array(buffer))}`;
}

const SOUND_PATTERNS: Record<SoundEffectName, ToneSegment[]> = {
  // 1. Crisp mechanical tap
  tap: [{ freq: 920, durationSec: 0.035, volume: 0.22 }],
  // 2. Bright 2-note save chime (C5 -> E5)
  success: [
    { freq: 523.25, durationSec: 0.075, volume: 0.26 },
    { freq: 659.25, durationSec: 0.14, volume: 0.28 },
  ],
  // 3. Arcade XP coin arpeggio (E5 -> G5 -> B5)
  xp: [
    { freq: 659.25, durationSec: 0.06, volume: 0.24 },
    { freq: 783.99, durationSec: 0.06, volume: 0.26 },
    { freq: 987.77, durationSec: 0.13, volume: 0.28 },
  ],
  // 4. Triumphant level-up / quest fanfare (C5 -> E5 -> G5 -> C6)
  levelUp: [
    { freq: 523.25, durationSec: 0.07, volume: 0.25 },
    { freq: 659.25, durationSec: 0.07, volume: 0.25 },
    { freq: 783.99, durationSec: 0.07, volume: 0.27 },
    { freq: 1046.5, durationSec: 0.22, volume: 0.3 },
  ],
  // 5. Budget / anomaly attention double-pulse (A4 -> A4)
  alert: [
    { freq: 440, durationSec: 0.08, volume: 0.26 },
    { freq: 0, durationSec: 0.04, volume: 0 },
    { freq: 440, durationSec: 0.12, volume: 0.28 },
  ],
  // 6. Soft low error thud
  error: [
    { freq: 210, durationSec: 0.08, volume: 0.28 },
    { freq: 145, durationSec: 0.13, volume: 0.26 },
  ],
};

const soundCache: Partial<Record<SoundEffectName, Audio.Sound>> = {};
let audioConfigured = false;

export async function playSound(name: SoundEffectName, enabled = true): Promise<void> {
  if (!enabled) return;
  try {
    if (!audioConfigured) {
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: false, shouldDuckAndroid: true });
      audioConfigured = true;
    }
    let sound = soundCache[name];
    if (!sound) {
      const uri = buildWavDataUri(SOUND_PATTERNS[name]);
      const created = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
      sound = created.sound;
      soundCache[name] = sound;
      return;
    }
    await sound.replayAsync();
  } catch {
    // Non-fatal if audio device is unavailable
  }
}
