import { ArcadeSound } from '../../arcade/types';
import { RetroAudioEngine } from '../../audio/RetroAudioEngine';
import { pickLang, RetroLang, tOs } from '../../i18n/retroI18n';
import { RetroPalette } from '../../theme/palettes';
import type { RetroDeckOS } from '../RetroDeckOS';

export type FormatPresetId = 'win98_cd' | 'winxp_cd' | 'nokia_7370';
export type FormatPhase = 'select' | 'confirm' | 'wiping' | 'installing' | 'complete';
export type PostFormatWinStyle = 'win98' | 'winxp';

export const POST_FORMAT_THEME_DURATION_SEC = 45;

/** Temporary post-format Windows 98 SE Classic Teal + 3D Silver Console Palette */
export const WIN98_TEMP_PALETTE: RetroPalette = {
  id: 'nokia',
  name: 'WINDOWS 98 SE',
  tagline: 'Classic #008080 Teal & 3D Silver',
  category: 'CRT',
  screenBg: '#008080',
  pixelOn: '#FFFFFF',
  pixelGlow: 'rgba(255, 255, 255, 0.22)',
  scanlineColor: 'rgba(0, 32, 32, 0.12)',
  bezelAccent: '#DFDFDF',
  ledColor: '#00FF00',
  keypadAccent: '#000080',
  textMuted: '#B8DFDF',
  isLightLcd: false,
  chassisBg: '#23262B',
  deckBg: '#2F333B',
  bezelBg: '#1B1E24',
  surfaceBg: '#3A3F48',
  surfaceBorder: '#9AA2B1',
  buttonBg: '#464C57',
  buttonBorder: '#C0C6D4',
};

/** Temporary post-format Windows XP Professional Luna Royal Blue + Olive Start Palette */
export const WINXP_TEMP_PALETTE: RetroPalette = {
  id: 'gba_cobalt',
  name: 'WINDOWS XP LUNA',
  tagline: 'Bliss Sky & Luna Royal Taskbar',
  category: 'CRT',
  screenBg: '#1E5BB8',
  pixelOn: '#FFFFFF',
  pixelGlow: 'rgba(255, 255, 255, 0.25)',
  scanlineColor: 'rgba(0, 24, 72, 0.12)',
  bezelAccent: '#45B630',
  ledColor: '#45B630',
  keypadAccent: '#245EDC',
  textMuted: '#B8D4FF',
  isLightLcd: false,
  chassisBg: '#0E2046',
  deckBg: '#152F66',
  bezelBg: '#102552',
  surfaceBg: '#1D3F85',
  surfaceBorder: '#4D84EB',
  buttonBg: '#234B9E',
  buttonBorder: '#6BA0FF',
};

export function getPostFormatPalette(style: PostFormatWinStyle): RetroPalette {
  return style === 'winxp' ? WINXP_TEMP_PALETTE : WIN98_TEMP_PALETTE;
}

export interface FormatPresetMeta {
  id: FormatPresetId;
  title: string;
  subtitle: string;
  badge: string;
  winStyle: PostFormatWinStyle;
}

export interface FormatSimState {
  phase: FormatPhase;
  presetIdx: number;
  backupHomework: boolean;
  wipePct: number;
  installPct: number;
  stalledAtBadSector: boolean;
  badSectorFixed: boolean;
  stallTimer: number;
  shakeTimer: number;
  hddTickTimer: number;
  abortWarnTimer: number;
  smackCount: number;
  extraScrews: number;
}

export const FORMAT_PRESET_IDS: FormatPresetId[] = ['win98_cd', 'winxp_cd', 'nokia_7370'];

export function createInitialFormatState(presetIdx = 0): FormatSimState {
  return {
    phase: 'select',
    presetIdx: Math.max(0, Math.min(FORMAT_PRESET_IDS.length - 1, presetIdx)),
    backupHomework: true,
    wipePct: 0,
    installPct: 0,
    stalledAtBadSector: false,
    badSectorFixed: false,
    stallTimer: 0,
    shakeTimer: 0,
    hddTickTimer: 0,
    abortWarnTimer: 0,
    smackCount: 0,
    extraScrews: 2,
  };
}

export function getFormatPresets(lang: RetroLang): FormatPresetMeta[] {
  return [
    {
      id: 'win98_cd',
      title: pickLang(lang, 'Windows 98 SE', 'Windows 98 SE'),
      subtitle: pickLang(lang, 'The teal desktop and a box of drivers', 'Yeşil masaüstü ve bir kutu sürücü'),
      badge: 'CD',
      winStyle: 'win98',
    },
    {
      id: 'winxp_cd',
      title: pickLang(lang, 'Windows XP SP3', 'Windows XP SP3'),
      subtitle: pickLang(lang, 'The blue taskbar, the green hill and Winamp', 'Mavi görev çubuğu, yeşil tepe ve Winamp'),
      badge: 'CD',
      winStyle: 'winxp',
    },
    {
      id: 'nokia_7370',
      title: pickLang(lang, '*#7370#', '*#7370#'),
      subtitle: pickLang(lang, 'Dialled on a phone, code 12345', 'Telefondan tuşlanır, kod 12345'),
      badge: 'DOS',
      winStyle: 'win98',
    },
  ];
}

export function getWipeLogLines(state: FormatSimState, lang: RetroLang): string[] {
  const presetId = FORMAT_PRESET_IDS[state.presetIdx] || 'win98_cd';
  const pct = state.wipePct;

  const homeworkLine = state.backupHomework
    ? pickLang(
        lang,
        'Copying the homework to D:',
        'Ödevler D sürücüsüne alınıyor'
      )
    : pickLang(
        lang,
        'Deleting the homework, all 8 GB',
        'Ödevler siliniyor, 8 GB'
      );

  const pool =
    presetId === 'nokia_7370'
      ? [
          pickLang(lang, 'Code 12345 accepted', 'Kod 12345 kabul edildi'),
          pickLang(lang, 'Erasing memory block 01', 'Bellek bloğu 01 siliniyor'),
          homeworkLine,
          pickLang(lang, 'Forgetting your Snake scores', 'Yılan skorların unutuluyor'),
          pickLang(lang, 'Emptying the dictionary', 'Sözlük boşaltılıyor'),
          state.badSectorFixed
            ? pickLang(lang, 'One hit and the sector works again', 'Bir tokat ve sektör düzeldi')
            : pickLang(lang, 'Checking the sectors', 'Sektörler denetleniyor'),
          pickLang(lang, 'Memory is empty', 'Bellek tertemiz'),
        ]
      : [
          pickLang(lang, 'Letting go of drive C:', 'C sürücüsü ayrılıyor'),
          homeworkLine,
          pickLang(lang, 'Deleting club_mix_final2.mp3', 'dj_kantik.mp3 siliniyor'),
          pickLang(lang, 'Deleting mirc32.exe', 'Yeni klasör (9) siliniyor'),
          pickLang(lang, 'Deleting crossfire.bsp', 'knight_patch.zip siliniyor'),
          state.badSectorFixed
            ? pickLang(lang, 'One hit and the sector works again', 'Bir tokat ve sektör düzeldi')
            : pickLang(lang, 'Looking for bad sectors', 'Bozuk sektör aranıyor'),
          pickLang(lang, 'Writing a new boot record', 'Yeni açılış kaydı yazılıyor'),
        ];

  const count = Math.max(1, Math.min(pool.length, Math.ceil((pct / 100) * pool.length)));
  return pool.slice(Math.max(0, count - 3), count);
}

export function getInstallEtaJoke(installPct: number, lang: RetroLang): string {
  if (installPct < 18) return pickLang(lang, '39 minutes', '39 dakika');
  if (installPct < 38) return pickLang(lang, '148 minutes', '148 dakika');
  if (installPct < 58) return pickLang(lang, '3 seconds', '3 saniye');
  if (installPct < 84) return pickLang(lang, '39 minutes', '39 dakika');
  return pickLang(lang, '1 second', '1 saniye');
}

const FULL_CD_KEY = 'FCKGW-RD800-3310X-VIP99';

export function getInstallCdKeySlice(installPct: number): string {
  const chars = Math.min(FULL_CD_KEY.length, Math.floor((installPct / 75) * FULL_CD_KEY.length));
  return FULL_CD_KEY.slice(0, chars);
}

export function getInstallDriverChecklist(
  installPct: number,
  lang: RetroLang,
  winStyle: PostFormatWinStyle = 'win98'
): { done: boolean; active: boolean; label: string }[] {
  const skinLabel =
    winStyle === 'winxp'
      ? pickLang(lang, 'Blue taskbar, green hill', 'Mavi görev çubuğu, yeşil tepe')
      : pickLang(lang, 'Teal desktop, grey windows', 'Yeşil masaüstü, gri pencereler');
  const items = [
    skinLabel,
    pickLang(lang, 'SoundBlaster 16', 'SoundBlaster 16 ses kartı'),
    pickLang(lang, 'DirectX 9.0c', 'DirectX 9.0c ve ekran kartı'),
    pickLang(lang, 'Winamp and WinRAR trial', 'Winamp ve WinRAR deneme'),
  ];
  const thresholds = [22, 48, 74, 96];
  return items.map((label, idx) => {
    const done = installPct >= thresholds[idx];
    const prev = idx === 0 ? 0 : thresholds[idx - 1];
    const active = !done && installPct >= prev;
    return { done, active, label };
  });
}

export const WIN_ACTIVATION_MIN_GUARD_MS = 350;

function clearPendingTechSmsTimer(os: RetroDeckOS) {
  if (os.postFormatTechSmsTimeout) {
    clearTimeout(os.postFormatTechSmsTimeout);
    os.postFormatTechSmsTimeout = null;
  }
}

export function activatePostFormatWinTheme(
  os: RetroDeckOS,
  style: PostFormatWinStyle,
  durationSec = POST_FORMAT_THEME_DURATION_SEC,
  startImmediately = true,
  nowMs = Date.now()
) {
  clearPendingTechSmsTimer(os);
  os.postFormatWinStyle = style;
  os.postFormatWinTimer = durationSec;
  os.postFormatWinActivationScreen = false;
  os.postFormatWinActivationShownAtMs = 0;

  if (startImmediately) {
    os.postFormatWinPendingBoot = false;
    os.postFormatWinExpiresAtMs = nowMs + durationSec * 1000;
  } else {
    os.postFormatWinPendingBoot = true;
    os.postFormatWinExpiresAtMs = null;
  }

  os.cb.onSetTemporaryPalette?.(getPostFormatPalette(style));
}

export function startPostFormatWinCountdownOnDesktopEntry(
  os: RetroDeckOS,
  nowMs = Date.now()
) {
  if (!os.postFormatWinStyle || !os.postFormatWinPendingBoot) return;
  const chosenStyle = os.postFormatWinStyle;
  const durationSec = os.postFormatWinTimer > 0 ? os.postFormatWinTimer : POST_FORMAT_THEME_DURATION_SEC;

  os.postFormatWinPendingBoot = false;
  os.postFormatWinExpiresAtMs = nowMs + durationSec * 1000;

  // Play Windows 98 / XP style ascending startup chime right as desktop lands!
  if (chosenStyle === 'winxp') {
    RetroAudioEngine.playNokiaMelody('8d#2 8a#1 8g#2 4d#2 4a#2', 155);
  } else {
    RetroAudioEngine.playNokiaMelody('8f1 8c2 8g2 4c3', 145);
  }

  // Deliver hilarious post-format technician SMS shortly after landing on Desktop
  clearPendingTechSmsTimer(os);
  const screws = os.formatSim.extraScrews;
  const savedHw = os.formatSim.backupHomework;
  os.postFormatTechSmsTimeout = setTimeout(() => {
    os.postFormatTechSmsTimeout = null;
    if (!os.postFormatWinStyle || os.postFormatWinActivationScreen) return;
    const lang = os.lang;
    const sender = pickLang(lang, 'PC guy', 'Bilgisayarcı');
    const osTag = chosenStyle === 'winxp' ? 'Windows XP Luna' : 'Windows 98 SE';
    const hwNoteEn = savedHw ? 'Your homework is on D:.' : 'R.I.P. your C: folders.';
    const hwNoteTr = savedHw ? "Ödevlerin D'de duruyor." : "C'deki her şey uçtu, geçmiş olsun.";
    const text = pickLang(
      lang,
      `Bro, fresh ${osTag} installed (45 second trial :D)! ${hwNoteEn} Left ${screws} extra case screws on the desk, runs faster now!`,
      `Kardeşim ${osTag} kurdum, cillop gibi oldu (45 saniyelik deneme :D). ${hwNoteTr} Kasadan ${screws} vida arttı, ellemeyelim!`
    );

    os.smsList.unshift({
      sender,
      title: `SIM•${chosenStyle.toUpperCase()}`,
      text,
      artKey: 'WINK',
      isLivePersona: false,
      isSimulated: true,
      timestamp: os.formatClock(),
      mood: pickLang(lang, 'Fresh', 'Tertemiz'),
    });
    if (os.smsList.length > 25) os.smsList.pop();
    os.smsIdx = 0;
    os.smsBanner = `${tOs('smsNewBanner', lang)}: ${sender}`;
    os.smsBannerTimer = 5.0;
    if (os.app !== 'sms' || os.keyLocked) {
      os.unreadSmsCount += 1;
    }
    os.saveSmsList();
    os.playActiveSmsTone();
  }, 1600);
}

/**
 * Wall-clock check for the 45-second temporary Windows 98 / XP aesthetic.
 * Accurately tracks elapsed time across OS screen changes, Arcade games, modals,
 * Keyguard screensaver, and Android/iOS backgrounding (`Date.now()`).
 */
export function syncPostFormatWinTimer(
  os: RetroDeckOS,
  nowMs = Date.now(),
  isAppActive = true
): boolean {
  if (
    !os.postFormatWinStyle ||
    os.postFormatWinActivationScreen ||
    os.postFormatWinExpiresAtMs === null
  ) {
    return false;
  }

  const remainingMs = os.postFormatWinExpiresAtMs - nowMs;
  if (remainingMs > 0) {
    os.postFormatWinTimer = remainingMs / 1000;
    return false;
  }

  os.postFormatWinTimer = 0;
  // Wait to present the interactive Activation screen & error tone until app is in foreground
  if (!isAppActive) {
    return false;
  }

  clearPendingTechSmsTimer(os);
  os.postFormatWinExpiresAtMs = null;
  os.postFormatWinPendingBoot = false;
  os.postFormatWinActivationScreen = true;
  os.postFormatWinActivationShownAtMs = nowMs;
  os.keyLocked = false;
  os.unlockStage = false;
  os.smsBannerTimer = 0;
  os.cb.onRequestKeyboard?.(false);

  // Classic two-tone Windows Genuine Advantage error chord
  RetroAudioEngine.playNokiaMelody('16g1 8c1', 165);
  os.cb.onWinTrialExpired?.();
  return true;
}

/**
 * Triggered on "Press any key to continue." on the WINDOWS ACTIVATION screen.
 * Restores the user's real RetroDeck OS theme, boots RetroDeck OS, and plays the iconic Nokia Startup Tune!
 */
export function dismissPostFormatWinActivation(
  os: RetroDeckOS,
  nowMs = Date.now(),
  bypassGuard = false
): boolean {
  if (!os.postFormatWinActivationScreen) return false;
  if (!bypassGuard && nowMs - os.postFormatWinActivationShownAtMs < WIN_ACTIVATION_MIN_GUARD_MS) {
    return false;
  }

  clearPendingTechSmsTimer(os);
  os.postFormatWinActivationScreen = false;
  os.postFormatWinActivationShownAtMs = 0;
  os.postFormatWinStyle = null;
  os.postFormatWinExpiresAtMs = null;
  os.postFormatWinPendingBoot = false;
  os.postFormatWinTimer = 0;

  os.cb.onSetTemporaryPalette?.(null);
  os.app = 'boot';
  os.bootTimer = 0;
  os.keyLocked = false;
  os.unlockStage = false;
  os.idleTimer = 0;
  os.cb.onRequestKeyboard?.(false);

  // Iconic Nokia Startup / Connecting People Melody!
  RetroAudioEngine.playStartupChime('nokia_connecting');
  return true;
}

export function clearPostFormatWinTheme(os: RetroDeckOS) {
  clearPendingTechSmsTimer(os);
  if (!os.postFormatWinStyle && !os.postFormatWinActivationScreen) return;
  os.postFormatWinStyle = null;
  os.postFormatWinTimer = 0;
  os.postFormatWinExpiresAtMs = null;
  os.postFormatWinPendingBoot = false;
  os.postFormatWinActivationScreen = false;
  os.postFormatWinActivationShownAtMs = 0;
  os.cb.onSetTemporaryPalette?.(null);
}

export function openFormatSimulator(os: RetroDeckOS, presetIdx = 0, skipToConfirm = false) {
  const next = createInitialFormatState(presetIdx);
  if (skipToConfirm) {
    next.phase = 'confirm';
  }
  os.formatSim = next;
  os.app = 'format';
  os.keyLocked = false;
  os.unlockStage = false;
  os.idleTimer = 0;
  os.cb.onRequestKeyboard?.(false);
}

export function finishFormatSimulationAndReboot(os: RetroDeckOS): ArcadeSound {
  const presets = getFormatPresets(os.lang);
  const preset = presets[os.formatSim.presetIdx] || presets[0];
  const chosenStyle: PostFormatWinStyle =
    preset.id === 'nokia_7370'
      ? Math.random() < 0.5
        ? 'winxp'
        : 'win98'
      : preset.winStyle;

  // Arm temporary Windows 98 / XP mode; 45s wall-clock countdown starts right as boot finishes!
  activatePostFormatWinTheme(os, chosenStyle, POST_FORMAT_THEME_DURATION_SEC, false);

  os.recordMajorSimEvent(
    'FORMAT_COMPLETE',
    `${preset?.title || 'FORMAT C:'} (${chosenStyle.toUpperCase()} THEME)`
  );

  os.app = 'boot';
  os.bootTimer = 0;
  os.cb.onRequestKeyboard?.(false);

  return 'powerup';
}

export function updateFormatSimFrame(
  os: RetroDeckOS,
  dt: number,
  dir: 'up' | 'down' | 'left' | 'right' | null,
  pressA: boolean,
  pressB: boolean
): ArcadeSound | null {
  const st = os.formatSim;

  if (st.shakeTimer > 0) {
    st.shakeTimer = Math.max(0, st.shakeTimer - dt);
  }
  if (st.abortWarnTimer > 0) {
    st.abortWarnTimer = Math.max(0, st.abortWarnTimer - dt);
  }

  // Stage 1: BIOS / Media Selection
  if (st.phase === 'select') {
    if (pressB) {
      os.app = 'desktop';
      return 'hit';
    }
    if (dir === 'up') {
      st.presetIdx = (st.presetIdx + FORMAT_PRESET_IDS.length - 1) % FORMAT_PRESET_IDS.length;
      return 'hit';
    }
    if (dir === 'down') {
      st.presetIdx = (st.presetIdx + 1) % FORMAT_PRESET_IDS.length;
      return 'hit';
    }
    if (dir === 'left' || dir === 'right') {
      st.backupHomework = !st.backupHomework;
      return 'score';
    }
    if (pressA) {
      st.phase = 'confirm';
      return 'score';
    }
    return null;
  }

  // Stage 2: Scary Retro Confirmation
  if (st.phase === 'confirm') {
    if (pressB) {
      st.phase = 'select';
      return 'hit';
    }
    if (dir === 'left' || dir === 'right') {
      st.backupHomework = !st.backupHomework;
      return 'hit';
    }
    if (pressA) {
      st.phase = 'wiping';
      st.wipePct = 0;
      st.installPct = 0;
      st.stalledAtBadSector = false;
      st.badSectorFixed = false;
      st.stallTimer = 0;
      st.smackCount = 0;
      st.extraScrews = 1 + Math.floor(Math.random() * 3);
      return 'explode';
    }
    return null;
  }

  // Stage 3: Sector-by-Sector Wiping + 68% Bad Sector "Smack Case" Gag
  if (st.phase === 'wiping') {
    if (pressB) {
      if (st.abortWarnTimer > 0) {
        os.app = 'desktop';
        return 'die';
      }
      st.abortWarnTimer = 3.0;
      st.shakeTimer = 0.25;
      return 'die';
    }

    if (st.stalledAtBadSector) {
      st.stallTimer += dt;
      if (pressA) {
        st.stalledAtBadSector = false;
        st.badSectorFixed = true;
        st.smackCount += 1;
        st.shakeTimer = 0.35;
        st.wipePct = 76;
        return 'explode';
      }
      if (st.stallTimer >= 2.8) {
        st.stalledAtBadSector = false;
        st.badSectorFixed = true;
        st.wipePct = 74;
        return 'score';
      }
      return null;
    }

    const prevPct = st.wipePct;
    st.wipePct += dt * 16.5;
    if (pressA) {
      st.wipePct += 8.5;
      st.smackCount += 1;
      st.shakeTimer = 0.14;
    }

    if (!st.badSectorFixed && prevPct < 68 && st.wipePct >= 68) {
      st.wipePct = 68;
      st.stalledAtBadSector = true;
      st.stallTimer = 0;
      st.shakeTimer = 0.25;
      return 'die';
    }

    if (st.wipePct >= 100) {
      st.wipePct = 100;
      st.phase = 'installing';
      st.installPct = 0;
      return 'powerup';
    }

    st.hddTickTimer += dt;
    if (pressA) return 'shoot';
    if (st.hddTickTimer >= 0.42) {
      st.hddTickTimer = 0;
      return 'hit';
    }
    return null;
  }

  // Stage 4: OS & Driver Pack Reinstallation ("39 Minutes Remaining" Gag)
  if (st.phase === 'installing') {
    if (pressB) {
      if (st.abortWarnTimer > 0) {
        os.app = 'desktop';
        return 'die';
      }
      st.abortWarnTimer = 3.0;
      st.shakeTimer = 0.22;
      return 'die';
    }

    st.installPct += dt * 15.5;
    if (pressA) {
      st.installPct += 10;
      st.shakeTimer = 0.1;
    }

    if (st.installPct >= 100) {
      st.installPct = 100;
      st.phase = 'complete';
      RetroAudioEngine.playNokiaMelody('16e2 16d2 8f#1 8g#1 16c#2 16b1 8d1 8e1 16b1 16a1 8c#1 8e1 4a1', 180);
      return 'powerup';
    }

    st.hddTickTimer += dt;
    if (pressA) return 'score';
    if (st.hddTickTimer >= 0.5) {
      st.hddTickTimer = 0;
      return 'hit';
    }
    return null;
  }

  // Stage 5: Complete Summary -> Reboot to Fresh Win98 / WinXP Desktop!
  if (st.phase === 'complete') {
    if (pressA || pressB) {
      return finishFormatSimulationAndReboot(os);
    }
    return null;
  }

  return null;
}
