import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler, DeviceEventEmitter, Modal, NativeModules, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PALETTE_STORAGE_KEY = '@retrodeck8_palette_v1';
const SCANLINES_STORAGE_KEY = '@retrodeck8_scanlines_v1';

import { titleCase } from './src/hardware/carts';
import { FONT, getHardwareColors, HardwareColors } from './src/hardware/colors';
import { ArcadeButton, ControlPad, PAD_WIDTH } from './src/hardware/ControlPad';
import { Key } from './src/hardware/Key';
import { RetroKeyboardDeck } from './src/components/RetroKeyboardDeck';
import { RetroNumericDeck } from './src/components/RetroNumericDeck';
import { ArcadeScreen } from './src/arcade/ArcadeScreen';
import { SCORE_LINE, startField } from './src/arcade/field';
import { CartridgeBayPage } from './src/components/CartridgeBayPage';
import { DevCartModal } from './src/components/DevCartModal';
import { ThemePickerModal } from './src/components/ThemePickerModal';
import { ARCADE_CARTRIDGES, isCartridgeProLocked } from './src/arcade/cartridges';
import {
  ArcadeCartridgeDef,
  ArcadeGameInstance,
  ArcadeInput,
  ArcadeSound,
  ArcadeStats,
} from './src/arcade/types';
import {
  FREE_PALETTE_ORDER,
  PALETTE_ORDER,
  RETRO_PALETTES,
  RetroPalette,
  RetroPaletteId,
  isPaletteProLocked,
} from './src/theme/palettes';
import { RetroAudioEngine } from './src/audio/RetroAudioEngine';
import { HighScoreService } from './src/arcade/HighScoreService';
import { RetroDeckOS } from './src/os/RetroDeckOS';
import { revenueCatService, SubscriptionStatus } from './src/services/revenueCatService';
import { simNotificationService } from './src/services/simNotificationService';
import { useTranslation } from './src/i18n/retroI18n';

const ACTION_NAMES: Record<string, [en: string, tr: string]> = {
  PAUSE: ['Pause', 'Durdur'], FIRE: ['Fire', 'Ateş'], DROP: ['Drop', 'Bırak'], CLR: ['Clear', 'Sil'], CLEAR: ['Clear', 'Sil'], EMP: ['Bomb', 'Bomba'],
  STAND: ['Stand', 'Kal'], SHUF: ['Shuffle', 'Karıştır'], SHUFFLE: ['Shuffle', 'Karıştır'], FLAG: ['Flag', 'Bayrak'], DUCK: ['Duck', 'Eğil'], SPIN: ['Spin', 'Çevir'],
  FLY: ['Fly', 'Uç'], BOMB: ['Bomb', 'Bomba'], CANCEL: ['Cancel', 'İptal'], TURBO: ['Boost', 'Hızlan'], SWAP: ['Swap', 'Değiştir'], SEL: ['Select', 'Seç'], SELECT: ['Select', 'Seç'],
  ROT: ['Rotate', 'Döndür'], ROTATE: ['Rotate', 'Döndür'], JUMP: ['Jump', 'Zıpla'], HIT: ['Hit', 'Kart al'], DIG: ['Dig', 'Aç'], SERVE: ['Serve', 'Servis'], MOVE: ['Move', 'Oyna'], RETRY: ['Again', 'Tekrar'],
};

/** What a key does in this game, in one word; nothing when the cartridge does not say. */
function actionName(label: string | undefined, key: string | undefined, tr: boolean): string | undefined {
  const word = label?.match(/\((.+)\)/)?.[1] ?? '';
  const names = ACTION_NAMES[word.toUpperCase()] ?? ACTION_NAMES[(key ?? '').toUpperCase()];
  return names?.[tr ? 1 : 0];
}

/** The case of the console, with its own rounded corners and lit edge. Drawn once, under everything that moves. */
const Shell = memo(function Shell({ color, radius }: { color: string; radius: number }) {
  return (
    <View pointerEvents="none" collapsable={false} renderToHardwareTextureAndroid style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: radius, boxShadow: SHELL_EDGE }]} />
    </View>
  );
});
const SHELL_EDGE = 'inset 0 2px 2px rgba(255,255,255,0.35), inset 0 -5px 6px rgba(0,0,0,0.32), inset 2px 0 3px rgba(255,255,255,0.12), inset -2px 0 3px rgba(0,0,0,0.18)';

type SoundState = 'on' | 'noMusic' | 'off';

/** The three keys under everything: home, sound, and the one that fits the moment. */
const FunctionKeys = memo(function FunctionKeys({ colors, scale, menu, sound, soundName, third, thirdLatched, onMenu, onSound, onThird }: {
  colors: HardwareColors; scale: number; menu: string; sound: SoundState; soundName: string; third: string; thirdLatched: boolean;
  onMenu: () => void; onSound: () => void; onThird: () => void;
}) {
  const key = { color: colors.key, ink: colors.keyInk, size: 17 * scale, style: { flex: 1, height: 50 * scale } };
  return (
    <View collapsable={false} renderToHardwareTextureAndroid style={{ flexDirection: 'row', gap: 18 * scale, paddingHorizontal: 22 * scale, paddingVertical: 10 * scale }}>
      <Key {...key} label={menu} onPress={onMenu} />
      <Key {...key} label={soundName} latched={sound === 'off'} onPress={onSound} />
      <Key {...key} label={third} latched={thirdLatched} onPress={onThird} />
    </View>
  );
});

function RetroDeckConsole() {
  const insets = useSafeAreaInsets();
  const { lang } = useTranslation();
  const initialCart = ARCADE_CARTRIDGES.find((c) => c.id === 'bounce-retro') || ARCADE_CARTRIDGES[0];
  const [osMode, setOsMode] = useState(true);
  const [activeCart, setActiveCart] = useState<ArcadeCartridgeDef>(initialCart);
  /** What the LCD leaves for a game under its score, in canvas units. */
  const gameRoomRef = useRef(240);
  const gameRef = useRef<ArcadeGameInstance>(initialCart.createGame(HighScoreService.getHighScore(initialCart.id)));
  const inputRef = useRef<ArcadeInput>({
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
  });

  const [stats, setStats] = useState<ArcadeStats>(() => gameRef.current.getStats());
  const [paletteId, setPaletteId] = useState<RetroPaletteId>('metaframe');
  const [tempPaletteOverride, setTempPaletteOverride] = useState<RetroPalette | null>(null);
  /** A Pro theme being tried on: the whole console wears it, nothing is saved. */
  const [trialId, setTrialId] = useState<RetroPaletteId | null>(null);
  const trialRef = useRef<{ id: RetroPaletteId; left: number } | null>(null);
  /** The Pro theme the console wears for a moment while the purchase screen is open. */
  const [showcaseId, setShowcaseId] = useState<RetroPaletteId | null>(null);
  const tempPaletteRef = useRef<RetroPalette | null>(null);
  tempPaletteRef.current = tempPaletteOverride;
  const [scanlines, setScanlines] = useState(false);
  const [isPro, setIsPro] = useState(() => revenueCatService.getStatus().isPro);
  const isProRef = useRef(isPro);
  isProRef.current = isPro;
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(() => RetroAudioEngine.getMuted());
  const [bgmEnabled, setBgmEnabled] = useState(() => RetroAudioEngine.getBgmEnabled());
  const [deckMode, setDeckMode] = useState<'pad' | 'num' | 'kbd'>('pad');
  const [, setKbdTick] = useState(0);
  const [bayVisible, setBayVisible] = useState(false);
  const [devCartVisible, setDevCartVisible] = useState(false);
  const [themeModalVisible, setThemeModalVisible] = useState(false);
  const modalOpenRef = useRef(false);
  modalOpenRef.current = bayVisible || devCartVisible || themeModalVisible;
  const appActiveRef = useRef(AppState.currentState === 'active');
  const [highScores, setHighScores] = useState<Record<string, number>>({});
  const [gameOverMenuSelection, setGameOverMenuSelection] = useState<number>(0);
  const gameOverMenuSelectionRef = useRef<number>(0);
  gameOverMenuSelectionRef.current = gameOverMenuSelection;
  const [cartridgeReady, setCartridgeReady] = useState<boolean>(true);
  const [j2meJarPath, setJ2meJarPath] = useState<string | undefined>(undefined);
  const j2meJarPathRef = useRef<string | undefined>(j2meJarPath);
  j2meJarPathRef.current = j2meJarPath;
  const j2meKeyboardValueRef = useRef('');
  const cartridgeReadyRef = useRef<boolean>(true);
  /** A game was started and can be returned to. */
  const gameOpenRef = useRef(false);
  cartridgeReadyRef.current = cartridgeReady;
  const paletteIdRef = useRef<RetroPaletteId>(paletteId);
  const scanlinesRef = useRef<boolean>(scanlines);
  const highScoresRef = useRef<Record<string, number>>(highScores);
  const prevInputRef = useRef<ArcadeInput>({
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
  });
  paletteIdRef.current = paletteId;
  scanlinesRef.current = scanlines;
  highScoresRef.current = highScores;

  const palette = osMode && showcaseId ? RETRO_PALETTES[showcaseId] : tempPaletteOverride || RETRO_PALETTES[trialId ?? paletteId];

  const endTrial = useCallback(() => {
    trialRef.current = null;
    setTrialId(null);
  }, []);

  useEffect(() => {
    if (!trialId) return;
    if (isPro) {
      // Bought while wearing it: it stays on.
      setPaletteId(trialId);
      AsyncStorage.setItem(PALETTE_STORAGE_KEY, trialId).catch(() => {});
      endTrial();
      return;
    }
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const passed = now - last;
      last = now;
      const trial = trialRef.current;
      const os = osRef.current;
      // The clock stands still on the purchase screen, so the theme does not vanish while someone decides.
      if (!trial || (osMode && os.app === 'pro' && os.proTheme === trial.id)) return;
      trial.left -= passed;
      if (trial.left > 0) return;
      endTrial();
      os.themeTrialEnded();
    }, 200);
    return () => clearInterval(timer);
  }, [trialId, isPro, osMode, endTrial]);

  useEffect(() => {
    const set = (still: boolean) => { osRef.current.reduceMotion = still; };
    AccessibilityInfo.isReduceMotionEnabled().then(set).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    osRef.current.lang = lang;
  }, [lang]);

  useEffect(() => {
    inputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
    };
    osRef.current.setNumericDeckActive?.(deckMode === 'num');
  }, [deckMode]);

  // Load persisted OS theme & CRT scanlines setting on boot
  useEffect(() => {
    AsyncStorage.getItem(PALETTE_STORAGE_KEY)
      .then((saved) => {
        if (saved && saved in RETRO_PALETTES) {
          setPaletteId(saved as RetroPaletteId);
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(SCANLINES_STORAGE_KEY)
      .then((saved) => {
        if (saved === '0' || saved === '1') {
          setScanlines(saved === '1');
        }
      })
      .catch(() => {});
  }, []);

  // Initialize Retro Synthesizer & Subscribe to High Scores
  useEffect(() => {
    RetroAudioEngine.init().catch(() => {});
    revenueCatService.initialize().then(() => {
      revenueCatService.getPackages().catch(() => {});
    }).catch(() => {});
    const unsubscribeRC = revenueCatService.subscribe((status: SubscriptionStatus) => {
      setIsPro(status.isPro);
    });

    const unsubscribeHS = HighScoreService.subscribe((scores) => {
      console.log('HIGH_SCORES_UPDATED:', JSON.stringify(scores));
      setHighScores(scores);
      const hs = scores[activeCart.id] || 0;
      if (hs > 0) {
        osRef.current.recordMajorSimEvent?.('HIGH_SCORE', `${activeCart.title}: ${hs} PTS`);
      }
      if (hs > 0 && gameRef.current.setHighScore) {
        gameRef.current.setHighScore(hs);
        setStats(gameRef.current.getStats());
      }
    });

    let inBackground = AppState.currentState !== 'active';
    appActiveRef.current = !inBackground;
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if ((nextState === 'background' || nextState === 'inactive') && !inBackground) {
        inBackground = true;
        appActiveRef.current = false;
        osRef.current.onAppBackgrounded?.();
      } else if (nextState === 'active' && inBackground) {
        inBackground = false;
        appActiveRef.current = true;
        osRef.current.onAppForegrounded?.();
      }
    });

    const unsubscribeNotifTap = simNotificationService.subscribeToNotificationTaps((queueId) => {
      setBayVisible(false);
      setDevCartVisible(false);
      setThemeModalVisible(false);
      setIsPaused(false);
      setOsMode(true);
      osRef.current.openFromSimNotificationTap?.(queueId);
    });

    return () => {
      unsubscribeRC();
      unsubscribeHS();
      appStateSub.remove();
      unsubscribeNotifTap();
    };
  }, [activeCart.id]);

  // Sound & Haptic dispatch
  const handleSoundEvent = useCallback((sound: ArcadeSound, from: 'menu' | 'back' | 'game' = 'menu') => {
    if (from === 'game') RetroAudioEngine.play(sound);
    else RetroAudioEngine.playMenu(sound, from === 'back');

    if (Platform.OS !== 'web') {
      switch (sound) {
        case 'hit':
        case 'shoot':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          break;
        case 'score':
        case 'powerup':
        case 'levelclear':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          break;
        case 'explode':
        case 'bomb':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          break;
        case 'die':
        case 'gameover':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
          break;
      }
    }
  }, []);

  const exitJ2meToDesktop = useCallback((stopNative: boolean) => {
    if (stopNative) {
      NativeModules.J2meModule?.stopGame();
    }
    j2meKeyboardValueRef.current = '';
    setJ2meJarPath(undefined);
    osRef.current.goDesktop();
    osRef.current.refreshJ2meGames();
    gameOverMenuSelectionRef.current = 0;
    setGameOverMenuSelection(0);
    setOsMode(true);
    setIsPaused(false);
    setDeckMode((m) => (m === 'num' ? 'num' : 'pad'));
    handleSoundEvent('hit');
  }, [handleSoundEvent]);

  useEffect(() => {
    osRef.current.refreshJ2meGames();
    const sub = DeviceEventEmitter.addListener('onJ2meExit', () => {
      if (!j2meJarPathRef.current) return;
      exitJ2meToDesktop(false);
    });
    return () => sub.remove();
  }, [exitJ2meToDesktop]);

  // Background 8-bit chiptune music during active arcade gameplay
  const shouldPlayGameBgm =
    !osMode &&
    !j2meJarPath &&
    !isPaused &&
    !cartridgeReady &&
    !stats.gameOver &&
    !stats.isMenu &&
    !bayVisible &&
    !devCartVisible &&
    !themeModalVisible &&
    !isMuted &&
    bgmEnabled;

  useEffect(() => {
    if (shouldPlayGameBgm) {
      RetroAudioEngine.startGameBgm(activeCart.id);
    } else {
      RetroAudioEngine.stopGameBgm();
    }
  }, [shouldPlayGameBgm, activeCart.id]);

  useEffect(() => {
    return () => {
      RetroAudioEngine.stopGameBgm();
    };
  }, []);

  // 60 FPS Fixed-Timestep Engine Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    const FIXED_STEP = 1 / 60; // 16.666 ms
    const MAX_ACCUM = 0.1; // 100ms clamp

    const loop = (now: number) => {
      let delta = (now - lastTime) / 1000;
      lastTime = now;

      if (delta > MAX_ACCUM) delta = MAX_ACCUM;
      accumulator += delta;

      // Keep post-format 45s Windows trial wall-clock timer synced even inside Arcade games & modals!
      if (!osMode || modalOpenRef.current || isPaused) {
        osRef.current.syncWinTrialTimer(Date.now(), appActiveRef.current);
      }

      if (modalOpenRef.current || j2meJarPathRef.current) {
        accumulator = 0;
      } else if (osMode) {
        // Read before the update: leaving an app clears the keys.
        const back = inputRef.current.b;
        let playedSound: ArcadeSound | null = null;
        while (accumulator >= FIXED_STEP) {
          accumulator -= FIXED_STEP;
          const s = osRef.current.update(inputRef.current, FIXED_STEP);
          if (s) playedSound = s;
        }
        if (playedSound) {
          if (playedSound !== 'hit' || RetroAudioEngine.getKeySoundStyle() !== 'silent') {
            handleSoundEvent(playedSound, back ? 'back' : 'menu');
          }
        }
        setStats(osRef.current.getStats());
      } else if (!isPaused) {
        // If cartridge ready overlay is active, wait for [A] press or tap before starting
        if (cartridgeReadyRef.current) {
          const input = inputRef.current;
          if (input.a || input.b) {
            cartridgeReadyRef.current = false;
            setCartridgeReady(false);
            handleSoundEvent('hit');
            // If the active game also has an internal isMenu, kick-start it
            if (gameRef.current.getStats().isMenu) {
              gameRef.current.update({ ...input, a: true }, FIXED_STEP);
            }
          }
          accumulator = 0;
          prevInputRef.current = { ...inputRef.current };
        } else {
          let playedSound: ArcadeSound | null = null;
          while (accumulator >= FIXED_STEP) {
            accumulator -= FIXED_STEP;
            const s = gameRef.current.update(inputRef.current, FIXED_STEP);
            if (s) playedSound = s;
          }

          if (playedSound) {
            handleSoundEvent(playedSound, 'game');
          }
          const currentStats = gameRef.current.getStats();
          setStats(currentStats);

          // Record high score immediately if score increased
          if (currentStats.score > 0) {
            HighScoreService.recordScore(activeCart.id, currentStats.score);
          }

          // Game Over Global Controls: Navigate [A] RESTART or [B] EXIT OS
          if (currentStats.gameOver && !isPaused) {
            const input = inputRef.current;
            const prev = prevInputRef.current;

            // Toggle selection with Left/Right/Up/Down
            if ((input.left && !prev.left) || (input.up && !prev.up)) {
              gameOverMenuSelectionRef.current = 0;
              setGameOverMenuSelection(0);
              handleSoundEvent('hit');
            } else if ((input.right && !prev.right) || (input.down && !prev.down)) {
              gameOverMenuSelectionRef.current = 1;
              setGameOverMenuSelection(1);
              handleSoundEvent('hit');
            }

            // [A] / [OK] Button executes the highlighted option (0: Restart, 1: Exit OS)
            if (input.a && !prev.a) {
              if (gameOverMenuSelectionRef.current === 1) {
                handleGoHomeOS();
              } else {
                handleReset();
                handleSoundEvent('powerup');
              }
            }
            // [B] Button confirms Exit to OS Desktop
            else if (input.b && !prev.b) {
              handleGoHomeOS();
            }
          }

          prevInputRef.current = { ...inputRef.current };
        }
      } else {
        accumulator = 0;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, osMode, handleSoundEvent, activeCart.id]);

  // Route all controls to the embedded MIDlet while a JAR is open.
  const sendJ2meTap = useCallback((key: string) => {
    NativeModules.J2meModule?.sendKeyEvent(key, true);
    setTimeout(() => NativeModules.J2meModule?.sendKeyEvent(key, false), 55);
  }, []);

  // Handle Keypad input
  const handleButtonChange = useCallback((btn: ArcadeButton, pressed: boolean) => {
    if (j2meJarPath) {
      const { NativeModules } = require('react-native');
      NativeModules.J2meModule?.sendKeyEvent(btn, pressed);
      return;
    }
    if (
      !osMode &&
      btn === 'b' &&
      activeCart.gamepadLabels.b?.toUpperCase().includes('PAUSE')
    ) {
      if (pressed) setIsPaused((current) => !current);
      return;
    }
    inputRef.current[btn] = pressed;
  }, [activeCart.gamepadLabels.b, j2meJarPath, osMode]);

  const handleNumericSoftKey = useCallback((dir: 'left' | 'right') => {
    if (j2meJarPath) {
      setKbdTick((t) => (t + 1) % 100000);
      return;
    }
    if (osMode) {
      osRef.current.pressNavDir?.(dir);
    } else {
      handleButtonChange(dir, true);
      setTimeout(() => handleButtonChange(dir, false), 65);
    }
    setKbdTick((t) => (t + 1) % 100000);
  }, [handleButtonChange, j2meJarPath, osMode]);

  // Cartridge Swap (preserve user's active OS theme)
  const handleSelectCartridge = useCallback((cart: ArcadeCartridgeDef) => {
    if (isCartridgeProLocked(cart.id, isProRef.current)) {
      setBayVisible(false);
      osRef.current.openProScreen('', null, cart.id);
      setOsMode(true);
      setIsPaused(false);
      handleSoundEvent('die');
      return;
    }
    const savedHighScore = HighScoreService.getHighScore(cart.id);
    startField(cart.id, gameRoomRef.current);
    const nextGame = cart.createGame(savedHighScore);
    nextGame.init();
    if (nextGame.setHighScore) nextGame.setHighScore(savedHighScore);
    gameRef.current = nextGame;
    gameOpenRef.current = true;
    setActiveCart(cart);
    setStats(gameRef.current.getStats());
    cartridgeReadyRef.current = true;
    setCartridgeReady(true);
    setGameOverMenuSelection(0);
    setIsPaused(false);
    setOsMode(false);
    setDeckMode('pad');
    // Clear button inputs so the [A] press that launched the game from OS/Bay doesn't bleed through
    inputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
    };
    prevInputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
    };
  }, []);

  const handleOpenDevCart = useCallback(() => {
    if (!isProRef.current) {
      setBayVisible(false);
      osRef.current.openProScreen('DEV STUDIO REQUIRES PRO!');
      setOsMode(true);
      setIsPaused(false);
      handleSoundEvent('die');
      return;
    }
    setBayVisible(false);
    setDevCartVisible(true);
  }, [handleSoundEvent]);

  // Burn & Load Custom Sucrase Dev Cartridge (preserve user's active OS theme)
  const handleBurnCustomCartridge = useCallback((cart: ArcadeCartridgeDef) => {
    const savedHighScore = HighScoreService.getHighScore(cart.id);
    startField(cart.id, gameRoomRef.current);
    const nextGame = cart.createGame(savedHighScore);
    nextGame.init();
    if (nextGame.setHighScore) nextGame.setHighScore(savedHighScore);
    gameRef.current = nextGame;
    gameOpenRef.current = true;
    setActiveCart(cart);
    setStats(gameRef.current.getStats());
    cartridgeReadyRef.current = true;
    setCartridgeReady(true);
    setGameOverMenuSelection(0);
    setIsPaused(false);
    setOsMode(false);
    setDeckMode('pad');
    inputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
    };
    prevInputRef.current = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
    };
    handleSoundEvent('powerup');
  }, [handleSoundEvent]);

  const handleSelectPalette = useCallback((next: RetroPaletteId) => {
    if (isPaletteProLocked(next, isProRef.current)) {
      setThemeModalVisible(false);
      setOsMode(true);
      setIsPaused(false);
      if (trialRef.current?.id === next) {
        // Seen it, wants it: only now comes the price.
        osRef.current.openProScreen('', next);
        handleSoundEvent('hit');
        return;
      }
      setTempPaletteOverride(null);
      osRef.current.clearPostFormatWinTheme?.();
      trialRef.current = { id: next, left: THEME_TRIAL_MS };
      setTrialId(next);
      osRef.current.openThemes(next);
      handleSoundEvent('powerup');
      return;
    }
    endTrial();
    setTempPaletteOverride(null);
    osRef.current.clearPostFormatWinTheme?.();
    setPaletteId(next);
    AsyncStorage.setItem(PALETTE_STORAGE_KEY, next).catch(() => {});
    handleSoundEvent('score');
  }, [handleSoundEvent]);

  const handleCyclePalette = useCallback(() => {
    endTrial();
    setTempPaletteOverride(null);
    osRef.current.clearPostFormatWinTheme?.();
    setPaletteId((prev) => {
      const pool = isProRef.current ? PALETTE_ORDER : FREE_PALETTE_ORDER;
      const idx = pool.indexOf(prev);
      const next = pool[(idx + 1) % pool.length];
      AsyncStorage.setItem(PALETTE_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const handleToggleScanlines = useCallback(() => {
    setScanlines((prev) => {
      const next = !prev;
      AsyncStorage.setItem(SCANLINES_STORAGE_KEY, next ? '1' : '0').catch(() => {});
      return next;
    });
  }, []);

  const osRef = useRef<RetroDeckOS>(
    new RetroDeckOS({
      getCartridges: () => ARCADE_CARTRIDGES,
      getHighScores: () => highScoresRef.current,
      onLaunchGame: (cart) => handleSelectCartridge(cart),
      onLaunchJ2me: async (savedAppPath?: string) => {
        if (!isProRef.current) {
          osRef.current.openProScreen('J2ME LOADER REQUIRES PRO!');
          setBayVisible(false);
          setOsMode(true);
          setIsPaused(false);
          setDeckMode('pad');
          return;
        }
        try {
          const { NativeModules, Alert } = require('react-native');
          if (!NativeModules.J2meModule) {
            Alert.alert('J2ME', 'J2meModule bulunamadi (APK eski olabilir)');
            return;
          }
          if (savedAppPath) {
            j2meKeyboardValueRef.current = '';
            setJ2meJarPath(savedAppPath);
            setOsMode(false);
            setIsPaused(false);
            setDeckMode('num');
            return;
          }
          const pickedPath: string | null = await NativeModules.J2meModule.pickJarFile();
          if (pickedPath) {
            j2meKeyboardValueRef.current = '';
            setJ2meJarPath(pickedPath);
            setOsMode(false);
            setIsPaused(false);
            setDeckMode('num');
          }
        } catch (e: any) {
          console.warn('J2ME pickJarFile error:', e);
        }
      },
      getInstalledJ2meGames: async () => {
        try {
          const list = await NativeModules.J2meModule?.listInstalledJars?.();
          return Array.isArray(list) ? list : [];
        } catch {
          return [];
        }
      },
      deleteInstalledJ2meGame: async (appPath: string) => {
        try {
          return Boolean(await NativeModules.J2meModule?.deleteInstalledJar?.(appPath));
        } catch {
          return false;
        }
      },
      onOpenCartVault: () => setBayVisible(true),
      onOpenDevCart: () => handleOpenDevCart(),
      onOpenThemePicker: () => setThemeModalVisible(true),
      onResetConsoleSettings: () => {
        endTrial();
        setTempPaletteOverride(null);
        setPaletteId('metaframe');
        setScanlines(false);
        AsyncStorage.multiRemove([PALETTE_STORAGE_KEY, SCANLINES_STORAGE_KEY]).catch(() => {});
      },
      onCyclePalette: () => handleCyclePalette(),
      onSelectPalette: (id) => handleSelectPalette(id),
      onSetTemporaryPalette: (temp) => setTempPaletteOverride(temp),
      onShowcasePalette: setShowcaseId,
      onWinTrialExpired: () => {
        setBayVisible(false);
        setDevCartVisible(false);
        setThemeModalVisible(false);
        setIsPaused(true);
        setOsMode(true);
        setDeckMode('pad');
      },
      getPaletteId: () => paletteIdRef.current,
      onToggleScanlines: () => handleToggleScanlines(),
      getPaletteName: () => tempPaletteRef.current?.name || RETRO_PALETTES[trialRef.current?.id ?? paletteIdRef.current].name,
      getThemeTrial: () => trialRef.current,
      getScanlines: () => scanlinesRef.current,
      onRequestKeyboard: (open) => {
        inputRef.current = {
          up: false,
          down: false,
          left: false,
          right: false,
          a: false,
          b: false,
        };
        setDeckMode(open ? 'kbd' : 'pad');
      },
      onPlaySound: (s) => {
        if (s === 'hit' && RetroAudioEngine.getKeySoundStyle() === 'silent') return;
        handleSoundEvent(s);
      },
      getIsPro: () => isProRef.current,
      onOpenPaywall: () => {
        revenueCatService.presentPaywall();
      },
      onOpenCustomerCenter: () => {
        revenueCatService.presentCustomerCenter();
      },
      onPurchasePackage: (type) => revenueCatService.purchasePackageByType(type),
      onRestorePurchases: async () => {
        const status = await revenueCatService.restorePurchases();
        return status.isPro;
      },
      onResetProDebug: async () => {
        await revenueCatService.resetProDebug();
      },
      getProPackages: () => revenueCatService.getCachedPackages(),
      getProExpirationDate: () => revenueCatService.getStatus().expirationDate,
    })
  );

  const kbdBinding = osRef.current.getKeyboardBinding();

  const handleGoHomeOS = () => {
    if (j2meJarPath) {
      exitJ2meToDesktop(true);
      return;
    }
    osRef.current.goDesktop();
    gameOverMenuSelectionRef.current = 0;
    setGameOverMenuSelection(0);
    setOsMode(true);
    setIsPaused(false);
    handleSoundEvent('hit');
  };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (j2meJarPath || !osMode) {
        handleGoHomeOS();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [j2meJarPath, osMode]);

  const handleReset = () => {
    if (osMode) {
      osRef.current.reset();
      return;
    }
    const savedHighScore = HighScoreService.getHighScore(activeCart.id);
    if (gameRef.current.setHighScore) {
      gameRef.current.setHighScore(savedHighScore);
    }
    gameRef.current.reset();
    setStats(gameRef.current.getStats());
    setCartridgeReady(true);
    gameOverMenuSelectionRef.current = 0;
    setGameOverMenuSelection(0);
    setIsPaused(false);
  };

  const handleToggleMute = useCallback(() => {
    const next = !RetroAudioEngine.getMuted();
    RetroAudioEngine.setMuted(next);
    setIsMuted(next);
  }, []);

  const handleToggleBgm = useCallback(() => {
    const next = !RetroAudioEngine.getBgmEnabled();
    RetroAudioEngine.setBgmEnabled(next);
    setBgmEnabled(next);
  }, []);

  const handleStartPress = useCallback(() => {
    if (j2meJarPath) {
      sendJ2meTap('softright');
      return;
    }
    if (osRef.current.postFormatWinActivationScreen) {
      osRef.current.dismissWinActivation();
      return;
    }
    if (osMode) {
      handleButtonChange('a', true);
      setTimeout(() => handleButtonChange('a', false), 65);
      handleSoundEvent('hit');
      return;
    }
    if (cartridgeReadyRef.current) {
      cartridgeReadyRef.current = false;
      setCartridgeReady(false);
      handleSoundEvent('hit');
      if (gameRef.current.getStats().isMenu) {
        gameRef.current.update({ ...inputRef.current, a: true }, 1 / 60);
      }
      return;
    }
    const curStats = gameRef.current.getStats();
    if (curStats.gameOver) {
      if (gameOverMenuSelectionRef.current === 1) {
        handleGoHomeOS();
      } else {
        handleReset();
        handleSoundEvent('powerup');
      }
      return;
    }
    if (curStats.isMenu) {
      handleButtonChange('a', true);
      setTimeout(() => handleButtonChange('a', false), 65);
      return;
    }
    setIsPaused((p) => !p);
    handleSoundEvent('hit');
  }, [j2meJarPath, sendJ2meTap, osMode, handleButtonChange, handleSoundEvent]);

  const handleHomePress = useCallback(() => {
    if (j2meJarPath) {
      exitJ2meToDesktop(true);
      return;
    }
    if (osRef.current.postFormatWinActivationScreen) {
      osRef.current.dismissWinActivation();
      return;
    }
    if (osMode) {
      setOsMode(false);
      setIsPaused(false);
      handleSoundEvent('powerup');
    } else {
      osRef.current.goDesktop();
      setOsMode(true);
      setIsPaused(false);
      handleSoundEvent('hit');
    }
  }, [j2meJarPath, osMode, handleSoundEvent]);

  const handleMenuPress = useCallback(() => {
    const os = osRef.current;
    // From inside an app the key leads to the first screen; from there it goes back to a game that is still in the slot.
    if (osMode && !j2meJarPath && !os.postFormatWinActivationScreen && (os.app !== 'desktop' || !gameOpenRef.current)) {
      os.goDesktop();
      handleSoundEvent('hit');
      return;
    }
    handleHomePress();
  }, [osMode, j2meJarPath, handleHomePress, handleSoundEvent]);

  const handleSoundPress = useCallback(() => {
    const muted = RetroAudioEngine.getMuted();
    const music = RetroAudioEngine.getBgmEnabled();
    // In a game: everything, no music, silent. Elsewhere there is no game music to turn off.
    if (!osMode && !j2meJarPath && !muted && music) {
      handleToggleBgm();
      return;
    }
    handleToggleMute();
    if (muted && !music) handleToggleBgm();
  }, [osMode, j2meJarPath, handleToggleBgm, handleToggleMute]);

  const handleThirdPress = useCallback(() => {
    if (osMode || j2meJarPath) {
      setDeckMode((m) => (m === 'num' ? 'kbd' : m === 'kbd' && !j2meJarPath ? 'pad' : 'num'));
      return;
    }
    handleStartPress();
  }, [osMode, j2meJarPath, handleStartPress]);

  // The console draws 60 times a second; the parts below keep still because everything they get keeps its identity.
  const window = useWindowDimensions();
  const [area, setArea] = useState({ w: window.width, h: window.height });
  const tr = lang === 'tr';
  const colors = useMemo(() => getHardwareColors(palette), [palette]);
  // The console lies free on the screen: 0.5 cm (32 dp) at the sides, a little less on narrow phones, and up to
  // 1.5 cm (95 dp) above and below, less where that would shrink it.
  const side = Math.min(32, area.w * 0.078);
  const gap = Math.min(95, (area.h - (740 * (area.w - 2 * side)) / 412) / 2);
  const padTop = Math.max(insets.top, 12, gap);
  const padBottom = Math.max(insets.bottom + 12, gap);
  const free = area.h - padTop - padBottom;
  // Everything is drawn for a 412 wide phone and scaled; short screens decide by their height.
  const s = Math.min((area.w - 2 * side) / 412, free / 740);
  const lcdWidth = 376 * s;
  // The LCD takes the height that the keys leave.
  const lcdAspect = Math.max(0.75, Math.min(1.2, (free - 20 - (18 + 236 + 74) * s) / lcdWidth));

  gameRoomRef.current = 320 * lcdAspect - SCORE_LINE;

  const playing = !osMode && !j2meJarPath;
  const controlsHint = titleCase(activeCart.controlsHint).replace(/\[([AB])\]/g, '$1');
  const ready = cartridgeReady || Boolean(stats.isMenu);
  const sound: SoundState = isMuted || RetroAudioEngine.getMuted() ? 'off' : playing && !bgmEnabled ? 'noMusic' : 'on';
  const soundName = sound === 'off' ? (tr ? 'Sessiz' : 'Muted') : sound === 'noMusic' ? (tr ? 'Müziksiz' : 'No music') : tr ? 'Ses' : 'Sound';
  const third = playing
    ? ready || stats.gameOver
      ? tr ? 'Başla' : 'Start'
      : isPaused ? (tr ? 'Devam' : 'Resume') : tr ? 'Duraklat' : 'Pause'
    : deckMode === 'pad'
      ? tr ? 'Rakamlar' : 'Numbers'
      : deckMode === 'num'
        ? tr ? 'Klavye' : 'Keyboard'
        : j2meJarPath ? (tr ? 'Rakamlar' : 'Numbers') : tr ? 'Yön tuşu' : 'D-pad';

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: '#0A0A0A',
          paddingTop: padTop,
          // The number and letter keys need more room: the case slides out at the bottom.
          paddingBottom: deckMode === 'pad' ? padBottom : Math.max(insets.bottom + 16, gap - 55),
        },
      ]}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        if (w !== area.w || h !== area.h) setArea({ w, h });
      }}
    >
      <StatusBar style="light" />
      <View style={[styles.device, { width: 412 * s, paddingTop: 18 * s }]}>
      <Shell color={colors.body} radius={36 * s} />
      <View style={{ width: lcdWidth + 20, alignSelf: 'center' }}>
        <ArcadeScreen
          game={osMode ? osRef.current : gameRef.current}
          stats={stats}
          palette={palette}
          scanlines={scanlines}
          isPaused={osMode ? false : isPaused}
          cartridgeTitle={j2meJarPath ? 'J2ME' : osMode ? osRef.current.getCurrentTitle() : titleCase(activeCart.title)}
          cartridgeId={activeCart.id}
          isOsMode={osMode}
          aspect={lcdAspect}
          controlsHint={controlsHint}
          onRestartGame={handleReset}
          onReturnToOS={handleGoHomeOS}
          gameOverMenuSelection={gameOverMenuSelection}
          cartridgeReady={cartridgeReady}
          j2meJarPath={j2meJarPath}
          onStartCartridge={() => {
            cartridgeReadyRef.current = false;
            setCartridgeReady(false);
            handleSoundEvent('hit');
            if (gameRef.current.getStats().isMenu) {
              gameRef.current.update(
                { up: false, down: false, left: false, right: false, a: true, b: false },
                1 / 60
              );
            }
          }}
        />
      </View>

      <View style={[styles.deck, { width: PAD_WIDTH * s }, deckMode !== 'pad' && { paddingHorizontal: 14 * s, paddingTop: 14 * s, paddingBottom: 4 * s }]}>
        {deckMode === 'kbd' ? (
          <RetroKeyboardDeck
            colors={colors}
            value={j2meJarPath ? j2meKeyboardValueRef.current : kbdBinding.value}
            placeholder={kbdBinding.placeholder}
            targetLabel={kbdBinding.targetLabel}
            secure={kbdBinding.secure}
            onChangeText={(next) => {
              if (j2meJarPath) {
                const previousChars = Array.from(j2meKeyboardValueRef.current);
                const nextChars = Array.from(next);
                if (nextChars.length > previousChars.length) {
                  nextChars.slice(previousChars.length).forEach((ch) => NativeModules.J2meModule?.sendCharacter(ch));
                } else if (nextChars.length < previousChars.length) {
                  for (let i = nextChars.length; i < previousChars.length; i++) sendJ2meTap('del');
                }
                j2meKeyboardValueRef.current = next;
                setKbdTick((t) => (t + 1) % 100000);
                return;
              }
              osRef.current.setKeyboardText(next);
              setKbdTick((t) => (t + 1) % 100000);
            }}
            onSubmit={() => {
              if (j2meJarPath) {
                sendJ2meTap('a');
                return;
              }
              osRef.current.submitKeyboard();
              setKbdTick((t) => (t + 1) % 100000);
            }}
          />
        ) : deckMode === 'num' ? (
          <RetroNumericDeck
            colors={colors}
            onControlChange={(key, pressed) => {
              if (!j2meJarPath) return;
              const mappedKey = key === 'OK' ? 'a' : key === 'BACK' ? 'b' : key === 'DEL' ? 'del' : key;
              NativeModules.J2meModule?.sendKeyEvent(mappedKey, pressed);
            }}
            onPressKey={(k) => {
              if (j2meJarPath) {
                if (k === 'END') {
                  exitJ2meToDesktop(true);
                  return;
                }
                setKbdTick((t) => (t + 1) % 100000);
                return;
              }
              osRef.current.pressNumericKey?.(k);
              setKbdTick((t) => (t + 1) % 100000);
            }}
            onNav={(dir) => {
              if (!j2meJarPath) osRef.current.pressNavDir?.(dir);
              setKbdTick((t) => (t + 1) % 100000);
            }}
            onSoftLeft={() => handleNumericSoftKey('left')}
            onSoftRight={() => handleNumericSoftKey('right')}
          />
        ) : (
          <ControlPad
            colors={colors}
            scale={s}
            aName={playing ? actionName(activeCart.gamepadLabels.aLabel, activeCart.gamepadLabels.a, tr) : undefined}
            bName={playing ? actionName(activeCart.gamepadLabels.bLabel, activeCart.gamepadLabels.b, tr) : undefined}
            turboLabel={playing ? 'Turbo' : undefined}
            onButtonChange={handleButtonChange}
          />
        )}
      </View>

      <View style={{ width: PAD_WIDTH * s, alignSelf: 'center', paddingBottom: 4 * s }}>
        <FunctionKeys
          colors={colors}
          scale={s}
          menu={tr ? 'Menü' : 'Menu'}
          sound={sound}
          soundName={soundName}
          third={third}
          thirdLatched={playing && isPaused}
          onMenu={handleMenuPress}
          onSound={handleSoundPress}
          onThird={handleThirdPress}
        />
      </View>
      </View>

      {/* Full-Page Cartridge Vault Modal (smooth slide transition, keeps console mounted) */}
      <Modal
        visible={bayVisible}
        animationType="slide"
        transparent={false}
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setBayVisible(false)}
      >
        <View style={[styles.root, { backgroundColor: palette.chassisBg }]}>
          <CartridgeBayPage
            cartridges={ARCADE_CARTRIDGES}
            jarGames={osRef.current.j2meGames}
            activeCartridgeId={activeCart.id}
            palette={palette}
            highScores={highScores}
            isPro={isPro}
            onSelectCartridge={(cart) => {
              handleSelectCartridge(cart);
              setBayVisible(false);
            }}
            onSelectJarGame={(appPath) => {
              setBayVisible(false);
              osRef.current.cb.onLaunchJ2me?.(appPath);
            }}
            onDeleteJarGame={async (appPath) => {
              const ok = (await osRef.current.cb.deleteInstalledJ2meGame?.(appPath)) ?? false;
              if (ok) osRef.current.j2meGames = osRef.current.j2meGames.filter((g) => g.appPath !== appPath);
              return ok;
            }}
            onOpenDevCart={handleOpenDevCart}
            onBack={() => setBayVisible(false)}
          />
        </View>
      </Modal>

      {/* In-App Dev Cart Compiler Modal */}
      <DevCartModal
        visible={devCartVisible}
        palette={palette}
        onClose={() => setDevCartVisible(false)}
        onLoadCustomCartridge={handleBurnCustomCartridge}
      />

      {/* Visual Hardware & LCD Theme Studio Modal */}
      <ThemePickerModal
        visible={themeModalVisible}
        activePaletteId={paletteId}
        activePalette={palette}
        isPro={isPro}
        onSelectPalette={handleSelectPalette}
        onCyclePalette={() => {
          handleCyclePalette();
          handleSoundEvent('hit');
        }}
        onClose={() => setThemeModalVisible(false)}
      />
    </View>
  );
}

/** How long a Pro theme may be worn before it is bought. */
const THEME_TRIAL_MS = 20000;

export default function App() {
  const [ready, failed] = useFonts({
    ...Ionicons.font,
    [FONT.regular]: require('./assets/fonts/InstrumentSans-Regular.ttf'),
    [FONT.bold]: require('./assets/fonts/InstrumentSans-Bold.ttf'),
  });
  if (!ready && !failed) return <View style={styles.provider} />;
  return (
    <SafeAreaProvider style={styles.provider}>
      <RetroDeckConsole />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  provider: { flex: 1, backgroundColor: '#0A0A0A' },
  device: { flex: 1, alignSelf: 'center' },
  root: { flex: 1 },
  deck: { flex: 1, alignSelf: 'center', justifyContent: 'center' },
  strip: { fontFamily: FONT.bold, letterSpacing: -0.2 },
});
