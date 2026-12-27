import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArcadeSound } from '../arcade/types';
import { bytesToBase64 } from '../core/base64';
import { MUSIC, SHOTS, TUNES } from './sounds';

const KEY_SOUND_STORAGE_KEY = '@retrodeck8_key_sound_v1';
const VOLUME_STORAGE_KEY = '@retrodeck8_volume_v1';

export type KeypadSoundStyle =
  | 'metaframe'
  | 'classic'
  | 'thock'
  | 'gameboy'
  | 'nokia'
  | 'bubble'
  | 'silent';

export const KEYPAD_SOUND_STYLES: { id: KeypadSoundStyle; name: string }[] = [
  { id: 'metaframe', name: 'METAFRAME' },
  { id: 'classic', name: 'RETRO DEFAULT' },
  { id: 'thock', name: 'MECH THOCK' },
  { id: 'gameboy', name: 'GB BLIP' },
  { id: 'nokia', name: 'SOFT PIP' },
  { id: 'bubble', name: 'SOFT POP' },
  { id: 'silent', name: 'MUTE KEYS' },
];

// Dynamic safe load of expo-audio
let SafeExpoAudio: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('expo-audio');
  SafeExpoAudio = mod?.createAudioPlayer ? mod : mod?.default ? mod.default : mod;
} catch {
  SafeExpoAudio = null;
}

const SAMPLE_RATE = 22050;

/** Generates standard 44-byte RIFF WAV byte buffer for 16-bit signed mono PCM */
function createWavBuffer16(numSamples: number): { buffer: Uint8Array; view: DataView } {
  const dataBytes = numSamples * 2;
  const buffer = new Uint8Array(44 + dataBytes);
  const view = new DataView(buffer.buffer);

  buffer.set([0x52, 0x49, 0x46, 0x46], 0); // "RIFF"
  view.setUint32(4, 36 + dataBytes, true);
  buffer.set([0x57, 0x41, 0x56, 0x45], 8); // "WAVE"

  buffer.set([0x66, 0x6d, 0x74, 0x20], 12); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // ByteRate = SampleRate * 1 * 2
  view.setUint16(32, 2, true); // BlockAlign = 2
  view.setUint16(34, 16, true); // 16-bit signed PCM

  buffer.set([0x64, 0x61, 0x74, 0x61], 36); // "data"
  view.setUint32(40, dataBytes, true);

  return { buffer, view };
}

type ChimeWave = 'sine' | 'warm_pad' | 'bell' | 'crystal' | 'epiano' | 'brass' | 'pulse_soft' | 'click';

interface StartupVoice {
  freq: number;
  freqEnd?: number;
  startSec: number;
  durSec: number;
  attackSec: number;
  releaseSec: number;
  wave: ChimeWave;
  amp: number;
}

function sampleChimeWave(wave: ChimeWave, phaseRad: number, localT: number): number {
  switch (wave) {
    case 'sine':
      return Math.sin(phaseRad);
    case 'epiano':
      return (
        0.72 * Math.sin(phaseRad) +
        0.20 * Math.sin(phaseRad * 2) * Math.exp(-localT * 3.0) +
        0.16 * Math.sin(phaseRad * 3) * Math.exp(-localT * 10.0)
      );
    case 'bell':
      return (
        0.68 * Math.sin(phaseRad) +
        0.26 * Math.sin(phaseRad * 2) * Math.exp(-localT * 3.8) +
        0.12 * Math.sin(phaseRad * 4) * Math.exp(-localT * 9.5)
      );
    case 'crystal':
      return (
        0.48 * Math.sin(phaseRad * 0.998) +
        0.48 * Math.sin(phaseRad * 1.002) +
        0.22 * Math.sin(phaseRad * 2) * Math.exp(-localT * 2.2) +
        0.08 * Math.sin(phaseRad * 3) * Math.exp(-localT * 5.0)
      );
    case 'warm_pad':
      return (
        0.46 * Math.sin(phaseRad) +
        0.24 * Math.sin(phaseRad * 1.003) +
        0.24 * Math.sin(phaseRad * 0.997) +
        0.14 * Math.sin(phaseRad * 2) +
        0.05 * Math.sin(phaseRad * 3)
      );
    case 'brass':
      return Math.tanh(
        (0.55 * Math.sin(phaseRad) +
          0.28 * Math.sin(phaseRad * 2) +
          0.14 * Math.sin(phaseRad * 3) +
          0.06 * Math.sin(phaseRad * 4)) *
          1.15
      );
    case 'pulse_soft':
      return (
        0.64 * Math.sin(phaseRad) +
        0.26 * Math.sin(phaseRad * 2) +
        0.12 * Math.sin(phaseRad * 3)
      );
    case 'click':
      return Math.exp(-localT * 170) * Math.sin(phaseRad);
  }
}

/** Synthesizes lush 16-bit polyphonic startup chimes with ADSR envelopes and soft room reverb */
function synthesizePolyChimeUri(
  voices: StartupVoice[],
  totalSec: number,
  gain: number = 1.0,
  reverbMix: number = 0.24
): string {
  const numSamples = Math.max(400, Math.min(SAMPLE_RATE * 6, Math.floor(totalSec * SAMPLE_RATE)));
  const dry = new Float32Array(numSamples);

  for (const v of voices) {
    const startIdx = Math.max(0, Math.floor(v.startSec * SAMPLE_RATE));
    const endIdx = Math.min(numSamples, Math.floor((v.startSec + v.durSec) * SAMPLE_RATE));
    const len = endIdx - startIdx;
    if (len <= 0) continue;

    let phase = 0;
    for (let i = startIdx; i < endIdx; i++) {
      const localT = (i - startIdx) / SAMPLE_RATE;
      const u = (i - startIdx) / len;
      const curFreq = v.freqEnd ? v.freq + (v.freqEnd - v.freq) * u : v.freq;
      phase += (2 * Math.PI * curFreq) / SAMPLE_RATE;

      let env = 1.0;
      if (v.attackSec > 0 && localT < v.attackSec) {
        const ar = localT / v.attackSec;
        env *= 0.5 - 0.5 * Math.cos(Math.PI * ar);
      }
      const rem = v.durSec - localT;
      if (v.releaseSec > 0 && rem < v.releaseSec) {
        const rr = Math.max(0, rem / v.releaseSec);
        env *= Math.pow(rr, 1.45);
      }

      dry[i] += sampleChimeWave(v.wave, phase, localT) * v.amp * env;
    }
  }

  const tap1 = Math.floor(0.088 * SAMPLE_RATE);
  const tap2 = Math.floor(0.178 * SAMPLE_RATE);
  const { buffer, view } = createWavBuffer16(numSamples);
  const master = gain * 0.78;

  for (let i = 0; i < numSamples; i++) {
    const d1 = i >= tap1 ? dry[i - tap1] * reverbMix : 0;
    const d2 = i >= tap2 ? dry[i - tap2] * (reverbMix * 0.52) : 0;
    const wet = Math.tanh((dry[i] + d1 + d2) * 0.85) * master;
    const pcm = Math.max(-32767, Math.min(32767, Math.round(wet * 32767)));
    view.setInt16(44 + i * 2, pcm, true);
  }

  return `data:audio/wav;base64,${bytesToBase64(buffer)}`;
}

const SEMITONE_MAP: Record<string, number> = {
  c: 0,
  'c#': 1,
  d: 2,
  'd#': 3,
  e: 4,
  f: 5,
  'f#': 6,
  g: 7,
  'g#': 8,
  a: 9,
  'a#': 10,
  b: 11,
};

export interface NokiaNoteEvent {
  token: string;
  freq: number;
  durationSec: number;
  startSec: number;
}

/** Parses Nokia 3310 Composer notation (e.g. "8e2 8d2 4f#1 4g#1") into timed note events */
export function parseNokiaMelody(notation: string, bpm: number = 160): NokiaNoteEvent[] {
  const tokens = notation
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const beatSec = 60 / Math.max(40, Math.min(300, bpm));
  const events: NokiaNoteEvent[] = [];
  let cursor = 0;

  for (const tok of tokens) {
    const m = tok.toLowerCase().match(/^(1|2|4|8|16|32)(\.)?(-|[a-g]#?)([1-3])?$/);
    if (!m) continue;
    const div = parseInt(m[1], 10);
    const dotted = Boolean(m[2]);
    const noteStr = m[3];
    const oct = m[4] ? parseInt(m[4], 10) : 1;

    let dur = (4 / div) * beatSec;
    if (dotted) dur *= 1.5;

    let freq = 0;
    if (noteStr !== '-' && noteStr in SEMITONE_MAP) {
      const semi = SEMITONE_MAP[noteStr];
      // Octave 1 in Nokia Composer = C5 (523.25 Hz)
      const midi = 72 + (oct - 1) * 12 + semi;
      freq = 440 * Math.pow(2, (midi - 69) / 12);
    }

    events.push({
      token: tok,
      freq,
      durationSec: dur,
      startSec: cursor,
    });
    cursor += dur;
  }

  return events;
}

/** One cycle of a filtered pulse, bright and dark. A note starts bright and closes, like a plucked synth. */
const CYCLE = 1024;
let cycles: { bright: Float32Array; dark: Float32Array; soft: Float32Array } | null = null;
function getCycles() {
  if (cycles) return cycles;
  const make = (parts: number[]) =>
    Float32Array.from({ length: CYCLE }, (_, i) =>
      parts.reduce((sum, amp, k) => sum + amp * Math.sin((2 * Math.PI * (k + 1) * i) / CYCLE), 0)
    );
  cycles = {
    bright: make([0.6, 0.2, 0.26, 0.12, 0.13, 0.06, 0.07]),
    dark: make([0.72, 0.1, 0.06]),
    soft: make([0.75, 0.02, 0.03, 0.12]),
  };
  return cycles;
}

/** Plays a tune written in the app (own melodies, single keys) on the console's synth. */
export function synthesizeNokiaMelodyUri(
  notation: string,
  bpm: number = 160,
  gain: number = 1.0,
  softWave: boolean = false
): {
  uri: string;
  events: NokiaNoteEvent[];
  totalSec: number;
} {
  const events = parseNokiaMelody(notation, bpm);
  const totalSec = events.reduce((acc, e) => acc + e.durationSec, 0);
  const tailSec = 0.35;
  const numSamples = Math.max(200, Math.min(SAMPLE_RATE * 25, Math.floor((totalSec + tailSec) * SAMPLE_RATE)));
  const mix = new Float32Array(numSamples);
  const { bright, dark, soft } = getCycles();
  const release = Math.exp(-1 / (0.05 * SAMPLE_RATE));
  const close = Math.exp(-1 / (0.07 * SAMPLE_RATE));
  const fade = Math.exp(-1 / ((softWave ? 0.32 : 0.45) * SAMPLE_RATE));

  for (const ev of events) {
    if (ev.freq <= 0) continue;
    const start = Math.floor(ev.startSec * SAMPLE_RATE);
    const held = Math.floor(ev.durationSec * (softWave ? 1 : 0.82) * SAMPLE_RATE);
    const end = Math.min(numSamples, start + held + Math.floor(0.28 * SAMPLE_RATE));
    const step = (ev.freq * CYCLE) / SAMPLE_RATE;
    let phase = 0;
    let level = softWave ? 0.62 : 0.5;
    let open = 1;
    for (let i = start; i < end; i++) {
      const at = phase | 0;
      const wave = softWave ? soft[at] * open + dark[at] * (1 - open) : bright[at] * open + dark[at] * (1 - open);
      const attack = i - start < 50 ? (i - start) / 50 : 1;
      mix[i] += wave * level * attack;
      phase += step;
      if (phase >= CYCLE) phase -= CYCLE;
      open *= close;
      level *= i - start < held ? fade : release;
    }
  }

  const echo = Math.floor(0.14 * SAMPLE_RATE);
  const { buffer, view } = createWavBuffer16(numSamples);
  for (let i = 0; i < numSamples; i++) {
    if (i >= echo) mix[i] += mix[i - echo] * 0.16;
    const edge = Math.min(1, (numSamples - i) / 300);
    view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, mix[i] * edge * gain)) * 32000), true);
  }

  return {
    uri: `data:audio/wav;base64,${bytesToBase64(buffer)}`,
    events,
    totalSec,
  };
}

type ShotId = keyof typeof SHOTS;

/** How many copies of a sound may ring at once. */
const VOICES: Record<string, number> = { key1: 1, key2: 1, key3: 1, hit: 3, shoot: 3, explode: 2, score: 3, ok: 2, back: 2 };
/** Menus and games share sound names but not sounds: a refused tap is not a lost game. */
const MENU_SOUND: Partial<Record<ArcadeSound, ShotId>> = { powerup: 'ok', die: 'no' };
const MUSIC_LEVEL = 0.42;

/** One player, native or web. */
function createPlayer(source: number | string, volume: number): any {
  try {
    if (Platform.OS !== 'web') {
      const player = SafeExpoAudio?.createAudioPlayer?.(source, { keepAudioSessionActive: true });
      if (player) player.volume = volume;
      return player ?? null;
    }
    if (typeof Audio === 'undefined') return null;
    // On the web a bundled file is an object with its address.
    const asset = source as any;
    const audio = new Audio(typeof asset === 'string' ? asset : asset?.uri ?? asset?.default ?? String(asset));
    audio.volume = volume;
    return audio;
  } catch (err) {
    console.warn('[RetroAudioEngine] Could not open a sound:', err);
    return null;
  }
}

function startPlayer(player: any): void {
  try {
    player.play()?.catch?.(() => {});
  } catch {
    // The player was already released.
  }
}

function releasePlayer(player: any): void {
  try {
    player?.pause?.();
    player?.remove?.();
  } catch {
    // Already gone.
  }
}

export class RetroAudioEngine {
  private static pools: Record<string, { voices: any[]; next: number }> = {};
  private static keyTurn = 0;
  private static isInitialized = false;
  private static isMuted = false;
  private static bgmEnabled = true;
  private static masterVolume = 1.0; // 0.0 to 1.0
  private static keySoundStyle: KeypadSoundStyle = 'metaframe';
  private static melodyPlayer: any = null;
  private static notePlayer: any = null;
  private static bgmPlayer: any = null;
  private static bgmCart: string | null = null;
  private static bgmPlaying = false;

  public static getEffectiveGain(): number {
    if (this.masterVolume <= 0) return 0;
    return Math.pow(this.masterVolume, 1.8);
  }

  public static getVolume(): number {
    return this.masterVolume;
  }

  public static setVolume(vol: number, persist = true): void {
    const clamped = Math.max(0, Math.min(1, Math.round(vol * 10) / 10));
    this.masterVolume = clamped;
    if (persist) {
      AsyncStorage.setItem(VOLUME_STORAGE_KEY, String(clamped)).catch(() => {});
    }
    if (clamped === 0) {
      this.stopNokiaMelody();
    }
    if (this.melodyPlayer) {
      try {
        const gain = this.getEffectiveGain();
        this.melodyPlayer.volume = Platform.OS === 'web' ? gain * 0.9 : gain;
      } catch {}
    }
    if (this.bgmPlayer) this.bgmPlayer.volume = this.getEffectiveGain() * MUSIC_LEVEL;
  }

  public static getKeySoundStyle(): KeypadSoundStyle {
    return this.keySoundStyle;
  }

  public static setKeySoundStyle(style: KeypadSoundStyle, persist = true): void {
    this.keySoundStyle = style;
    if (persist) {
      AsyncStorage.setItem(KEY_SOUND_STORAGE_KEY, style).catch(() => {});
    }
  }

  public static setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (muted) {
      this.stopNokiaMelody();
      this.stopGameBgm();
    }
  }

  public static getMuted(): boolean {
    return this.isMuted;
  }

  public static getBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public static setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopGameBgm();
    }
  }

  /** Pauses the music; the same game picks it up where it stopped. */
  public static stopGameBgm(): void {
    this.bgmPlaying = false;
    try {
      this.bgmPlayer?.pause?.();
    } catch {
      this.bgmPlayer = null;
    }
  }

  public static startGameBgm(cartId: string): void {
    // Piano Tiles plays its own melody, one note per tap.
    const source = MUSIC[cartId];
    const gain = this.getEffectiveGain();
    if (!source || this.isMuted || !this.bgmEnabled || gain <= 0) {
      this.stopGameBgm();
      return;
    }
    if (this.bgmCart !== cartId || !this.bgmPlayer) {
      releasePlayer(this.bgmPlayer);
      this.bgmPlayer = createPlayer(source, gain * MUSIC_LEVEL);
      this.bgmCart = cartId;
      this.bgmPlaying = false;
      if (this.bgmPlayer) this.bgmPlayer.loop = true;
    }
    if (!this.bgmPlayer || this.bgmPlaying) return;
    this.bgmPlayer.volume = gain * MUSIC_LEVEL;
    this.bgmPlaying = true;
    startPlayer(this.bgmPlayer);
  }

  public static stopNokiaMelody(): void {
    try {
      if (this.melodyPlayer) {
        if (typeof this.melodyPlayer.pause === 'function') this.melodyPlayer.pause();
        if (typeof this.melodyPlayer.remove === 'function') this.melodyPlayer.remove();
        this.melodyPlayer = null;
      }
    } catch {
      this.melodyPlayer = null;
    }
  }

  public static playNokiaMelody(notation: string, bpm: number = 160): {
    events: NokiaNoteEvent[];
    totalSec: number;
  } {
    this.stopNokiaMelody();
    const gain = this.getEffectiveGain();
    const audible = !this.isMuted && gain > 0;
    const recorded = TUNES[`${notation}|${bpm}`];
    if (recorded || !audible) {
      const events = parseNokiaMelody(notation, bpm);
      const totalSec = events.reduce((acc, e) => acc + e.durationSec, 0);
      if (audible) this.playOnMelodyPlayer(recorded, gain);
      return { events, totalSec };
    }
    const { uri, events, totalSec } = synthesizeNokiaMelodyUri(notation, bpm);
    this.playOnMelodyPlayer(uri, gain);
    return { events, totalSec };
  }

  public static playNokiaNote(token: string, bpm: number = 160, softWave: boolean = false): void {
    const gain = this.getEffectiveGain();
    if (this.isMuted || gain <= 0) return;
    const { uri } = synthesizeNokiaMelodyUri(token, bpm, 1, softWave);
    releasePlayer(this.notePlayer);
    this.notePlayer = createPlayer(uri, gain);
    if (this.notePlayer) startPlayer(this.notePlayer);
  }

  /** Plays the Morse "S-M-S" (... -- ...) message tone */
  public static playNokiaSmsTone(): void {
    this.playNokiaMelody(
      '16e2 32- 16e2 32- 16e2 8- 8e2 32- 8e2 8- 16e2 32- 16e2 32- 16e2',
      170
    );
  }

  /** Plays a classic 425 Hz dual-pulse outgoing phone ringback tone ("tuuu... tuuu...") */
  public static playOutgoingRingback(): void {
    const gain = this.getEffectiveGain();
    if (this.isMuted || gain <= 0) return;
    const uri = synthesizePolyChimeUri(
      [
        {
          startSec: 0.05,
          durSec: 0.75,
          freq: 425,
          wave: 'sine',
          amp: 0.42,
          attackSec: 0.02,
          releaseSec: 0.04,
        },
        {
          startSec: 2.0,
          durSec: 0.75,
          freq: 425,
          wave: 'sine',
          amp: 0.42,
          attackSec: 0.02,
          releaseSec: 0.04,
        },
      ],
      3.1,
      gain,
      0.03
    );
    this.playOnMelodyPlayer(uri, gain);
  }

  /** Speaks an operator voice message using device TTS when not muted */
  public static speakPhoneOperator(text: string, lang: 'en' | 'tr' = 'en'): void {
    const gain = this.getEffectiveGain();
    if (this.isMuted || gain <= 0) return;
    try {
      const Speech = require('expo-speech');
      Speech.stop?.();
      Speech.speak?.(text, {
        language: lang === 'tr' ? 'tr-TR' : 'en-US',
        pitch: 0.96,
        rate: 0.95,
        volume: Math.min(1, gain),
      });
    } catch {
      // ignore if native speech module is unavailable
    }
  }

  /** Stops any active operator voice message */
  public static stopPhoneOperator(): void {
    try {
      const Speech = require('expo-speech');
      Speech.stop?.();
    } catch {
      // ignore
    }
  }

  private static playOnMelodyPlayer(source: number | string, gain: number): void {
    this.stopNokiaMelody();
    if (this.isMuted || gain <= 0) return;
    this.melodyPlayer = createPlayer(source, gain);
    if (this.melodyPlayer) startPlayer(this.melodyPlayer);
  }

  /**
   * Plays warm 16-bit polyphonic startup chimes tailored to each OS/console identity.
   */
  public static playStartupChime(soundIdOrStyle?: string, fallbackStyle?: string): void {
    const key = (soundIdOrStyle || '').toLowerCase();
    const hint = (fallbackStyle || '').toLowerCase();
    if (key === 'silent' || key === 'mute') return;

    const gain = this.getEffectiveGain();
    if (this.isMuted || gain <= 0) return;

    const resolveId = (): string => {
      if (key && key !== 'auto') return key;
      if (hint.includes('nexus')) return 'nexus_holo';
      if (hint.includes('windows_7') || hint.includes('win7') || hint.includes('aero')) return 'windows_7';
      if (hint.includes('windows_8') || hint.includes('win8')) return 'windows_7';
      if (hint.includes('xp')) return 'windows_xp';
      if (hint.includes('95') || hint.includes('98') || hint.includes('windows')) return 'windows_95';
      if (hint.includes('mac')) return 'macos_modern';
      if (hint.includes('psp')) return 'psp_crystal';
      if (hint.includes('xbox')) return 'xbox_360';
      if (hint.includes('gameboy') || hint.includes('famicom')) return 'gameboy_dmg';
      if (hint.includes('cyber')) return 'cyber_synth';
      if (hint.includes('pipboy')) return 'pipboy_vault';
      return 'nokia_connecting';
    };

    const id = resolveId();
    let uri = '';

    if (id === 'nexus_holo') {
      // Deep quantum bass swell + shimmering Cmaj9 crystal orbital cascade
      uri = synthesizePolyChimeUri(
        [
          { freq: 65.41, freqEnd: 130.81, startSec: 0.01, durSec: 1.9, attackSec: 0.08, releaseSec: 1.2, wave: 'warm_pad', amp: 0.28 },
          { freq: 196.00, startSec: 0.04, durSec: 2.0, attackSec: 0.10, releaseSec: 1.3, wave: 'warm_pad', amp: 0.26 },
          { freq: 392.00, startSec: 0.06, durSec: 0.9, attackSec: 0.015, releaseSec: 0.6, wave: 'epiano', amp: 0.30 },
          { freq: 523.25, startSec: 0.16, durSec: 1.0, attackSec: 0.015, releaseSec: 0.7, wave: 'crystal', amp: 0.32 },
          { freq: 659.25, startSec: 0.28, durSec: 1.1, attackSec: 0.015, releaseSec: 0.8, wave: 'crystal', amp: 0.34 },
          { freq: 987.77, startSec: 0.42, durSec: 1.3, attackSec: 0.015, releaseSec: 1.0, wave: 'bell', amp: 0.32 },
          { freq: 1174.66, startSec: 0.56, durSec: 1.5, attackSec: 0.02, releaseSec: 1.15, wave: 'crystal', amp: 0.34 },
        ],
        2.25,
        gain,
        0.32
      );
    } else if (id === 'windows_7') {
      // Crystal Frutiger Aero 4-note glass bell chime (B4 -> E5 -> F#5 -> B5) over warm sky pad
      uri = synthesizePolyChimeUri(
        [
          { freq: 246.94, startSec: 0.0, durSec: 1.9, attackSec: 0.12, releaseSec: 1.1, wave: 'warm_pad', amp: 0.22 },
          { freq: 329.63, startSec: 0.16, durSec: 1.75, attackSec: 0.14, releaseSec: 1.0, wave: 'warm_pad', amp: 0.20 },
          { freq: 493.88, startSec: 0.02, durSec: 1.1, attackSec: 0.015, releaseSec: 0.75, wave: 'bell', amp: 0.34 },
          { freq: 659.25, startSec: 0.20, durSec: 1.2, attackSec: 0.015, releaseSec: 0.85, wave: 'bell', amp: 0.36 },
          { freq: 739.99, startSec: 0.38, durSec: 1.25, attackSec: 0.015, releaseSec: 0.90, wave: 'crystal', amp: 0.34 },
          { freq: 987.77, startSec: 0.58, durSec: 1.5, attackSec: 0.015, releaseSec: 1.15, wave: 'crystal', amp: 0.38 },
        ],
        2.25,
        gain,
        0.28
      );
    } else if (id === 'windows_xp') {
      // Warm Eb major marimba/e-piano melody + lush orchestral chord swell
      uri = synthesizePolyChimeUri(
        [
          { freq: 622.25, startSec: 0.02, durSec: 0.48, attackSec: 0.015, releaseSec: 0.28, wave: 'epiano', amp: 0.38 },
          { freq: 466.16, startSec: 0.22, durSec: 0.45, attackSec: 0.015, releaseSec: 0.28, wave: 'epiano', amp: 0.34 },
          { freq: 415.30, startSec: 0.42, durSec: 0.55, attackSec: 0.015, releaseSec: 0.34, wave: 'epiano', amp: 0.36 },
          { freq: 311.13, startSec: 0.64, durSec: 0.75, attackSec: 0.02, releaseSec: 0.48, wave: 'epiano', amp: 0.36 },
          { freq: 466.16, startSec: 0.86, durSec: 1.55, attackSec: 0.02, releaseSec: 1.05, wave: 'epiano', amp: 0.34 },
          // Warm brass/string chord underneath
          { freq: 155.56, startSec: 0.64, durSec: 1.85, attackSec: 0.16, releaseSec: 1.15, wave: 'warm_pad', amp: 0.24 },
          { freq: 311.13, startSec: 0.84, durSec: 1.65, attackSec: 0.14, releaseSec: 1.05, wave: 'brass', amp: 0.20 },
          { freq: 392.00, startSec: 0.86, durSec: 1.62, attackSec: 0.16, releaseSec: 1.05, wave: 'warm_pad', amp: 0.22 },
          { freq: 587.33, startSec: 0.90, durSec: 1.55, attackSec: 0.18, releaseSec: 1.00, wave: 'crystal', amp: 0.16 },
        ],
        2.6,
        gain,
        0.26
      );
    } else if (id === 'windows_95') {
      // Brian Eno-inspired dreamy ambient glass & e-piano chord bloom
      uri = synthesizePolyChimeUri(
        [
          { freq: 174.61, startSec: 0.0, durSec: 1.3, attackSec: 0.14, releaseSec: 0.6, wave: 'warm_pad', amp: 0.22 },
          { freq: 261.63, startSec: 0.04, durSec: 1.2, attackSec: 0.10, releaseSec: 0.6, wave: 'epiano', amp: 0.26 },
          { freq: 440.00, startSec: 0.14, durSec: 1.1, attackSec: 0.06, releaseSec: 0.6, wave: 'bell', amp: 0.26 },
          { freq: 659.25, startSec: 0.34, durSec: 1.1, attackSec: 0.05, releaseSec: 0.7, wave: 'crystal', amp: 0.24 },
          // Resolution swell
          { freq: 233.08, startSec: 0.85, durSec: 1.9, attackSec: 0.18, releaseSec: 1.15, wave: 'warm_pad', amp: 0.24 },
          { freq: 349.23, startSec: 0.88, durSec: 1.85, attackSec: 0.16, releaseSec: 1.15, wave: 'warm_pad', amp: 0.22 },
          { freq: 587.33, startSec: 0.95, durSec: 1.75, attackSec: 0.12, releaseSec: 1.15, wave: 'epiano', amp: 0.26 },
          { freq: 783.99, startSec: 1.15, durSec: 1.60, attackSec: 0.08, releaseSec: 1.15, wave: 'crystal', amp: 0.22 },
        ],
        2.85,
        gain,
        0.30
      );
    } else if (id === 'windows_98') {
      // Rich 1998 desktop warm synth-bell chord progression
      uri = synthesizePolyChimeUri(
        [
          { freq: 174.61, startSec: 0.02, durSec: 1.95, attackSec: 0.08, releaseSec: 1.1, wave: 'warm_pad', amp: 0.24 },
          { freq: 349.23, startSec: 0.02, durSec: 0.65, attackSec: 0.02, releaseSec: 0.4, wave: 'epiano', amp: 0.32 },
          { freq: 523.25, startSec: 0.18, durSec: 0.70, attackSec: 0.02, releaseSec: 0.45, wave: 'epiano', amp: 0.30 },
          { freq: 698.46, startSec: 0.36, durSec: 1.45, attackSec: 0.02, releaseSec: 0.95, wave: 'bell', amp: 0.32 },
          { freq: 880.00, startSec: 0.56, durSec: 1.45, attackSec: 0.02, releaseSec: 1.00, wave: 'crystal', amp: 0.30 },
          { freq: 1046.50, startSec: 0.78, durSec: 1.40, attackSec: 0.02, releaseSec: 1.05, wave: 'crystal', amp: 0.28 },
        ],
        2.3,
        gain,
        0.25
      );
    } else if (id === 'macos_modern') {
      // Iconic Cupertino warm F# Major chord bloom — rich harmonics audible on both phone speakers & headphones
      uri = synthesizePolyChimeUri(
        [
          { freq: 92.50, startSec: 0.015, durSec: 2.30, attackSec: 0.025, releaseSec: 1.60, wave: 'warm_pad', amp: 0.28 },
          { freq: 185.00, startSec: 0.015, durSec: 2.30, attackSec: 0.02, releaseSec: 1.60, wave: 'brass', amp: 0.34 },
          { freq: 277.18, startSec: 0.015, durSec: 2.25, attackSec: 0.02, releaseSec: 1.55, wave: 'brass', amp: 0.32 },
          { freq: 369.99, startSec: 0.02, durSec: 2.20, attackSec: 0.02, releaseSec: 1.55, wave: 'epiano', amp: 0.36 },
          { freq: 466.16, startSec: 0.02, durSec: 2.15, attackSec: 0.025, releaseSec: 1.50, wave: 'warm_pad', amp: 0.30 },
          { freq: 554.37, startSec: 0.025, durSec: 2.10, attackSec: 0.025, releaseSec: 1.50, wave: 'crystal', amp: 0.28 },
          { freq: 739.99, startSec: 0.03, durSec: 1.95, attackSec: 0.03, releaseSec: 1.40, wave: 'crystal', amp: 0.24 },
        ],
        2.45,
        gain,
        0.24
      );
    } else if (id === 'macos_classic') {
      // System 7 warm C major bell chord
      uri = synthesizePolyChimeUri(
        [
          { freq: 261.63, startSec: 0.02, durSec: 1.65, attackSec: 0.02, releaseSec: 1.15, wave: 'epiano', amp: 0.28 },
          { freq: 329.63, startSec: 0.02, durSec: 1.65, attackSec: 0.02, releaseSec: 1.15, wave: 'epiano', amp: 0.24 },
          { freq: 392.00, startSec: 0.02, durSec: 1.65, attackSec: 0.02, releaseSec: 1.15, wave: 'bell', amp: 0.24 },
          { freq: 523.25, startSec: 0.03, durSec: 1.65, attackSec: 0.02, releaseSec: 1.15, wave: 'crystal', amp: 0.24 },
        ],
        1.8,
        gain,
        0.22
      );
    } else if (id === 'psp_crystal') {
      // Sony PSP/PS3 airy glass string shimmer
      uri = synthesizePolyChimeUri(
        [
          { freq: 261.63, startSec: 0.02, durSec: 2.0, attackSec: 0.18, releaseSec: 1.2, wave: 'warm_pad', amp: 0.22 },
          { freq: 392.00, startSec: 0.08, durSec: 1.9, attackSec: 0.18, releaseSec: 1.2, wave: 'warm_pad', amp: 0.20 },
          { freq: 659.25, startSec: 0.10, durSec: 1.3, attackSec: 0.02, releaseSec: 0.9, wave: 'crystal', amp: 0.26 },
          { freq: 783.99, startSec: 0.24, durSec: 1.3, attackSec: 0.02, releaseSec: 0.9, wave: 'crystal', amp: 0.26 },
          { freq: 987.77, startSec: 0.38, durSec: 1.4, attackSec: 0.02, releaseSec: 1.0, wave: 'crystal', amp: 0.28 },
          { freq: 1174.66, startSec: 0.54, durSec: 1.5, attackSec: 0.03, releaseSec: 1.15, wave: 'bell', amp: 0.24 },
        ],
        2.2,
        gain,
        0.30
      );
    } else if (id === 'ps1_legend') {
      // Deep 1994 PlayStation bass swell + bright fifths crystal pad
      uri = synthesizePolyChimeUri(
        [
          { freq: 73.42, startSec: 0.02, durSec: 2.4, attackSec: 0.22, releaseSec: 1.35, wave: 'warm_pad', amp: 0.30 },
          { freq: 146.83, startSec: 0.05, durSec: 2.35, attackSec: 0.20, releaseSec: 1.35, wave: 'warm_pad', amp: 0.26 },
          { freq: 220.00, startSec: 0.20, durSec: 2.15, attackSec: 0.22, releaseSec: 1.30, wave: 'brass', amp: 0.20 },
          { freq: 587.33, startSec: 0.55, durSec: 1.85, attackSec: 0.16, releaseSec: 1.20, wave: 'crystal', amp: 0.24 },
          { freq: 880.00, startSec: 0.65, durSec: 1.75, attackSec: 0.16, releaseSec: 1.20, wave: 'crystal', amp: 0.24 },
          { freq: 1174.66, startSec: 0.80, durSec: 1.60, attackSec: 0.16, releaseSec: 1.15, wave: 'bell', amp: 0.20 },
        ],
        2.55,
        gain,
        0.28
      );
    } else if (id === 'xbox_360') {
      // Xbox 360 warm power orb sweep + woody-glass E major chord
      uri = synthesizePolyChimeUri(
        [
          { freq: 92.50, freqEnd: 164.81, startSec: 0.02, durSec: 0.85, attackSec: 0.10, releaseSec: 0.45, wave: 'sine', amp: 0.34 },
          { freq: 329.63, startSec: 0.22, durSec: 1.55, attackSec: 0.06, releaseSec: 1.05, wave: 'epiano', amp: 0.28 },
          { freq: 415.30, startSec: 0.28, durSec: 1.50, attackSec: 0.06, releaseSec: 1.05, wave: 'epiano', amp: 0.24 },
          { freq: 493.88, startSec: 0.34, durSec: 1.45, attackSec: 0.06, releaseSec: 1.05, wave: 'bell', amp: 0.26 },
          { freq: 659.25, startSec: 0.42, durSec: 1.45, attackSec: 0.05, releaseSec: 1.10, wave: 'crystal', amp: 0.28 },
        ],
        1.95,
        gain,
        0.24
      );
    } else if (id === 'gameboy_dmg') {
      // Authentic crisp Game Boy "ba-DING!" (B5 -> E6/B6 clean soft pulse)
      uri = synthesizePolyChimeUri(
        [
          { freq: 987.77, startSec: 0.02, durSec: 0.085, attackSec: 0.005, releaseSec: 0.03, wave: 'pulse_soft', amp: 0.42 },
          { freq: 1975.53, startSec: 0.105, durSec: 0.72, attackSec: 0.005, releaseSec: 0.58, wave: 'pulse_soft', amp: 0.46 },
        ],
        0.92,
        gain,
        0.12
      );
    } else if (id === 'sega_sonic') {
      // Warm 16-bit dual-chord retro fanfare
      uri = synthesizePolyChimeUri(
        [
          { freq: 392.00, startSec: 0.02, durSec: 0.22, attackSec: 0.015, releaseSec: 0.08, wave: 'brass', amp: 0.28 },
          { freq: 493.88, startSec: 0.02, durSec: 0.22, attackSec: 0.015, releaseSec: 0.08, wave: 'brass', amp: 0.28 },
          { freq: 523.25, startSec: 0.24, durSec: 0.85, attackSec: 0.015, releaseSec: 0.55, wave: 'brass', amp: 0.30 },
          { freq: 659.25, startSec: 0.24, durSec: 0.85, attackSec: 0.015, releaseSec: 0.55, wave: 'crystal', amp: 0.26 },
          { freq: 783.99, startSec: 0.24, durSec: 0.85, attackSec: 0.015, releaseSec: 0.55, wave: 'bell', amp: 0.24 },
        ],
        1.2,
        gain,
        0.18
      );
    } else if (id === 'cyber_synth') {
      // Sleek analog synthwave Cm9 pad + clean arpeggio
      uri = synthesizePolyChimeUri(
        [
          { freq: 130.81, startSec: 0.02, durSec: 1.75, attackSec: 0.08, releaseSec: 1.0, wave: 'warm_pad', amp: 0.28 },
          { freq: 196.00, startSec: 0.02, durSec: 1.75, attackSec: 0.08, releaseSec: 1.0, wave: 'warm_pad', amp: 0.22 },
          { freq: 523.25, startSec: 0.05, durSec: 0.32, attackSec: 0.01, releaseSec: 0.18, wave: 'epiano', amp: 0.28 },
          { freq: 622.25, startSec: 0.17, durSec: 0.32, attackSec: 0.01, releaseSec: 0.18, wave: 'epiano', amp: 0.28 },
          { freq: 783.99, startSec: 0.29, durSec: 0.38, attackSec: 0.01, releaseSec: 0.22, wave: 'crystal', amp: 0.28 },
          { freq: 932.33, startSec: 0.41, durSec: 0.45, attackSec: 0.01, releaseSec: 0.28, wave: 'crystal', amp: 0.28 },
          { freq: 1174.66, startSec: 0.54, durSec: 1.15, attackSec: 0.02, releaseSec: 0.85, wave: 'crystal', amp: 0.30 },
        ],
        1.85,
        gain,
        0.26
      );
    } else if (id === 'pipboy_vault') {
      // Mechanical tube relay click + warm CRT hum + gentle phosphor chime
      uri = synthesizePolyChimeUri(
        [
          { freq: 1650, startSec: 0.02, durSec: 0.035, attackSec: 0.001, releaseSec: 0.025, wave: 'click', amp: 0.40 },
          { freq: 1400, startSec: 0.11, durSec: 0.035, attackSec: 0.001, releaseSec: 0.025, wave: 'click', amp: 0.34 },
          { freq: 120.0, startSec: 0.14, durSec: 1.25, attackSec: 0.12, releaseSec: 0.75, wave: 'warm_pad', amp: 0.20 },
          { freq: 392.00, startSec: 0.24, durSec: 0.45, attackSec: 0.015, releaseSec: 0.28, wave: 'epiano', amp: 0.30 },
          { freq: 523.25, startSec: 0.40, durSec: 0.45, attackSec: 0.015, releaseSec: 0.28, wave: 'epiano', amp: 0.32 },
          { freq: 659.25, startSec: 0.56, durSec: 0.90, attackSec: 0.015, releaseSec: 0.65, wave: 'bell', amp: 0.34 },
        ],
        1.55,
        gain,
        0.18
      );
    } else {
      this.playOnMelodyPlayer(SHOTS.boot, gain);
      return;
    }

    this.playOnMelodyPlayer(uri, gain);
  }

  /** Plays a distinct keypad dialer tone for 0-9, *, # */
  public static playDialKey(key: string): void {
    const map: Record<string, string> = {
      '1': '16c1',
      '2': '16d1',
      '3': '16e1',
      '4': '16f1',
      '5': '16g1',
      '6': '16a1',
      '7': '16b1',
      '8': '16c2',
      '9': '16d2',
      '*': '16e2',
      '0': '16f2',
      '#': '16g2',
    };
    this.playNokiaNote(map[key] || '16c2', 180);
  }

  public static async init(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      const savedStyle = await AsyncStorage.getItem(KEY_SOUND_STORAGE_KEY);
      if (savedStyle && KEYPAD_SOUND_STYLES.some((s) => s.id === savedStyle)) {
        this.keySoundStyle = savedStyle as KeypadSoundStyle;
      }
      const savedVol = await AsyncStorage.getItem(VOLUME_STORAGE_KEY);
      if (savedVol !== null) {
        const parsed = parseFloat(savedVol);
        if (!Number.isNaN(parsed)) {
          this.masterVolume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      // ignore storage read failure
    }

    if (Platform.OS !== 'web') {
      try {
        await SafeExpoAudio?.setAudioModeAsync?.({
          playsInSilentMode: true,
          interruptionMode: 'mixWithOthers',
          shouldPlayInBackground: true,
          staysActiveInBackground: true,
        });
      } catch (e) {
        console.warn('[RetroAudioEngine] Native init error:', e);
      }
    }
    // Opened ahead, so the first press is not late.
    ['key1', 'key2', 'key3', 'ok', 'back', 'no', 'hit', 'score', 'shoot', 'explode'].forEach((id) => this.pool(id));
  }

  private static pool(id: ShotId): { voices: any[]; next: number } {
    const known = this.pools[id];
    if (known) return known;
    const gain = this.getEffectiveGain();
    const voices = Array.from({ length: VOICES[id] ?? 1 }, () => createPlayer(SHOTS[id], gain)).filter(Boolean);
    return (this.pools[id] = { voices, next: 0 });
  }

  private static playShot(id: ShotId): void {
    const gain = this.getEffectiveGain();
    if (this.isMuted || gain <= 0) return;
    const pool = this.pool(id);
    const player = pool.voices[pool.next % pool.voices.length];
    if (!player) return;
    pool.next = (pool.next + 1) % pool.voices.length;
    try {
      player.volume = gain;
      if (Platform.OS === 'web') {
        player.currentTime = 0;
        startPlayer(player);
      } else {
        player.seekTo(0).then(() => startPlayer(player), () => startPlayer(player));
      }
    } catch (err) {
      console.warn('[RetroAudioEngine] play error:', err);
    }
  }

  /** A sound from a game. */
  public static play(sound: ArcadeSound): void {
    if (sound === 'hit' && this.keySoundStyle === 'silent') return;
    this.playShot(sound);
  }

  /** A sound from the console itself: keys, menus, refusals. */
  public static playMenu(sound: ArcadeSound, back = false): void {
    if (sound !== 'hit') {
      this.playShot(MENU_SOUND[sound] ?? sound);
      return;
    }
    if (this.keySoundStyle === 'silent') return;
    if (back) this.playShot('back');
    else if (this.keySoundStyle === 'metaframe') this.playShot(`key${(this.keyTurn = (this.keyTurn % 3) + 1)}`);
    else this.playShot(`key_${this.keySoundStyle}`);
  }
}
