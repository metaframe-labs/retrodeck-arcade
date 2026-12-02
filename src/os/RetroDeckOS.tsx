import React from 'react';
import { View, Text, Pressable, Platform, Image, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Battery from 'expo-battery';
import { Ionicons } from '@expo/vector-icons';
import {
  ArcadeCartridgeDef,
  ArcadeGameInstance,
  ArcadeInput,
  ArcadeSound,
  ArcadeStats,
} from '../arcade/types';
import { isCartridgeProLocked } from '../arcade/cartridges';
import {
  PALETTE_ORDER,
  RETRO_PALETTES,
  RetroPalette,
  RetroPaletteId,
  isPaletteProLocked,
} from '../theme/palettes';
import {
  NokiaNoteEvent,
  RetroAudioEngine,
  KEYPAD_SOUND_STYLES,
} from '../audio/RetroAudioEngine';
import {
  somaRadioService,
  SOMA_CHANNELS,
  SomaChannel,
} from '../services/somaRadioService';
import {
  BYOK_PROVIDERS,
  BYOKChatMessage,
  BYOKConfig,
  DEFAULT_BYOK_CONFIG,
  callBYOKAIChat,
  getProviderMeta,
  getProviderModel,
  loadBYOKConfig,
  saveBYOKConfig,
} from '../services/byokAiService';

export interface RetroDeckOSCallbacks {
  getCartridges: () => ArcadeCartridgeDef[];
  getHighScores: () => Record<string, number>;
  onLaunchGame: (cart: ArcadeCartridgeDef) => void;
  onLaunchJ2me?: (savedAppPath?: string) => void;
  getInstalledJ2meGames?: () => Promise<SavedJ2meGame[]>;
  deleteInstalledJ2meGame?: (appPath: string) => Promise<boolean>;
  onOpenCartVault: () => void;
  onOpenDevCart?: () => void;
  onOpenThemePicker?: () => void;
  onResetConsoleSettings?: () => void;
  onCyclePalette: () => void;
  onSelectPalette?: (id: RetroPaletteId) => void;
  onSetTemporaryPalette?: (palette: RetroPalette | null) => void;
  onWinTrialExpired?: () => void;
  getPaletteId?: () => RetroPaletteId;
  onToggleScanlines: () => void;
  getPaletteName: () => string;
  getScanlines: () => boolean;
  onRequestKeyboard?: (open: boolean) => void;
  onPlaySound?: (sound: ArcadeSound) => void;
  getIsPro?: () => boolean;
  onOpenPaywall?: () => void;
  onOpenCustomerCenter?: () => void;
  onPurchasePackage?: (type: 'weekly' | 'monthly' | 'yearly' | 'lifetime') => Promise<{ success: boolean; isPro: boolean; userCancelled?: boolean }>;
  onRestorePurchases?: () => Promise<boolean>;
  onResetProDebug?: () => Promise<void>;
  getProPackages?: () => { type: 'weekly' | 'monthly' | 'yearly' | 'lifetime'; title: string; priceString: string; badge?: string }[];
  getProExpirationDate?: () => string | null;
}


import { styles } from './retroOsStyles';
import {
  renderStatusLeft,
  renderStatusRight,
  renderDesktop,
  renderArcadeBrowser,
  renderSetup,
  renderWallpapers,
  renderThemes,
  renderPro,
  renderJ2meInfo,
  renderDeviceInfo,
} from './render/renderCoreApps';
import { renderLockScreen } from './render/renderLockScreen';
import {
  renderWap,
  renderAiApp,
  renderPhone,
  renderContacts,
  renderSms,
  renderProfiles,
} from './render/renderCommsApps';
import {
  renderRadio,
  renderCalc,
  renderClock,
  renderSynth,
  renderPaint,
  renderWeather,
  renderNotes,
  renderStats,
  renderTerm,
} from './render/renderMediaToolApps';
import {
  renderFormatApp,
  renderWinActivationScreen,
  renderWinPostFormatBoot,
  renderWinPostFormatTaskbar,
  renderWinPostFormatTopBar,
} from './render/renderFormatApp';
import { renderStoreApp } from './render/renderStoreApp';
import { renderProgramsFolder } from './render/renderProgramsFolder';
import { renderBootScreen } from './render/renderBootScreen';
import { getWinVariant, isWinUiActive } from './render/winChromeHelper';
import { StoreDownloadState } from './engine/storeSimEngine';
import {
  FormatSimState,
  PostFormatWinStyle,
  clearPostFormatWinTheme,
  createInitialFormatState,
  dismissPostFormatWinActivation,
  openFormatSimulator,
  syncPostFormatWinTimer,
} from './engine/formatSimEngine';
import { pushTermLinesImpl, execTermCmdImpl } from './engine/retroOsShell';
import {
  triggerLivePersonaSmsImpl,
  executeAiActionsImpl,
  sendAiMessageImpl,
  sendPictureSmsToAiImpl,
  fetchWapPageImpl,
  fetchWeatherImpl,
} from './engine/retroOsAiAndNet';
import {
  AutonomousSimState,
  getOrCreatePersonaState,
  loadAutonomousSimState,
  rollAutonomousSmsIntervalSec,
  saveAutonomousSimState,
} from './engine/autonomousSmsSim';
import {
  ScheduledSimSmsItem,
  simNotificationService,
} from '../services/simNotificationService';
import {
  getControlsHintImpl,
  getKeyboardBindingImpl,
  setKeyboardTextImpl,
  submitKeyboardImpl,
} from './engine/retroOsKeyboard';
import {
  executePhoneKeyImpl,
  pressNumericKeyImpl,
  updateOsFrameImpl,
} from './engine/retroOsInput';
import {
  CLOCK_FACE_STORAGE_KEY,
  WEATHER_CITY_STORAGE_KEY,
  NOTES_STORAGE_KEY,
  MY_TUNES_STORAGE_KEY,
  SMS_TONE_STORAGE_KEY,
  SMS_LIST_STORAGE_KEY,
  LIVE_AI_SMS_STORAGE_KEY,
  LIVE_SMS_HISTORY_STORAGE_KEY,
  CONTACTS_STORAGE_KEY,
  WALLPAPER_STORAGE_KEY,
  WALLPAPER_CUSTOM_URI_KEY,
  WALLPAPER_DIM_STORAGE_KEY,
  WALLPAPER_DIM_OPACITIES,
  MENU_STYLE_STORAGE_KEY,
  STARTUP_SOUND_STORAGE_KEY,
  INSTALLED_APPS_STORAGE_KEY,
  STARTUP_SOUND_OPTIONS,
  StartupSoundId,
  DESKTOP_MENU_STYLES,
  isMenuStyleProLocked,
  isStartupSoundProLocked,
  isWallpaperProLocked,
  DesktopMenuStyle,
  hexWithAlpha,
  DEFAULT_CONTACTS_BY_LANG,
  RetroContact,
  DYNAMIC_MOODS,
  UNEXPECTED_TWISTS,
  DEFAULT_CUSTOM_TUNES,
  OsAppId,
  SavedJ2meGame,
  PixelSpan,
  DesktopIcon,
  DESKTOP_ICONS,
  STORE_APP_IDS,
  WEATHER_CITIES,
  WeatherSpriteKey,
  WEATHER_SPRITES,
  decodeWmoWeather,
  PixelNoteItem,
  DEFAULT_NOTES,
  WAP_BOOKMARKS,
  WAP_DEFAULT_VISIBLE_LINES,
  WAP_LINE_COLUMNS,
  parseHtmlToWapLines,
  PicArtKey,
  ALL_PIC_ART_KEYS,
  PIC_BANNERS,
  NokiaPicSms,
  LiveSmsPersona,
  LIVE_SMS_PERSONAS,
  REAL_POSTCARDS,
  POSTCARD_STAMPS,
  INITIAL_PIC_MESSAGES,
  DIAL_KEYS,
  NOKIA_PROFILES,
  NOKIA_OPERATORS,
  NokiaSong,
  NOKIA_SONGS,
  NOKIA_SMS_TONES,
  COMPOSER_KEYS,
  CALC_KEYS,
  TERM_PRESETS,
  PAINT_ARTWORKS,
  stripEmojis,
  stripMarkdownForLcd,
  wrapTextLines,
} from './retroOsData';
import {
  i18nService,
  RetroLang,
  tOs,
  pickLang,
} from '../i18n/retroI18n';

export type { PicArtKey } from './retroOsData';

export class RetroDeckOS implements ArcadeGameInstance {
  /** @internal */ cb: RetroDeckOSCallbacks;
  /** @internal */ app: OsAppId = 'boot';
  /** @internal */ bootTimer = 0;
  /** @internal */ bootChimePlayed = false;
  /** @internal */ uptime = 0;
  /** @internal */ lang: RetroLang = 'en';

  // Keyguard & Screensaver state
  /** @internal */ keyLocked = false;
  /** @internal */ unlockStage = false; // true after pressing A once while locked ("NOW PRESS * / UP")
  /** @internal */ unlockHintTimer = 0;
  /** @internal */ idleTimer = 0;

  // Input edge / repeat
  /** @internal */ moveCd = 0;
  /** @internal */ prevA = false;
  /** @internal */ prevB = false;
  /** @internal */ prevUp = false;
  /** @internal */ prevDown = false;
  /** @internal */ prevLeft = false;
  /** @internal */ prevRight = false;

  // Nokia multi-tap text entry state
  /** @internal */ multiTapKey: string | null = null;
  /** @internal */ multiTapIdx = 0;
  /** @internal */ multiTapLastAt = 0;
  /** @internal */ multiTapCase: 'abc' | 'ABC' | '123' = 'abc';

  // Desktop 4x3 cursor
  /** @internal */ deskIdx = 0;

  // In-LCD Arcade Browser & Saved J2ME Library
  /** @internal */ gameIdx = 0;
  /** @internal */ j2meGames: SavedJ2meGame[] = [];
  /** @internal */ j2meIdx = 0;
  /** @internal */ j2meDeleteConfirm = false;
  /** @internal */ j2meShowInfo = false;

  /** @internal */ refreshJ2meGames() {
    this.cb.getInstalledJ2meGames?.()
      .then((list) => {
        if (!Array.isArray(list)) return;
        this.j2meGames = list;
        const maxIdx = list.length; // last slot = "+ CHOOSE JAR"
        if (this.j2meIdx > maxIdx) this.j2meIdx = Math.max(0, maxIdx);
      })
      .catch(() => {});
  }

  /** @internal */ async removeSelectedJ2meGame(): Promise<boolean> {
    const target = this.j2meGames[this.j2meIdx];
    if (!target || !this.cb.deleteInstalledJ2meGame) return false;
    const ok = await this.cb.deleteInstalledJ2meGame(target.appPath);
    if (ok) {
      this.j2meGames = this.j2meGames.filter((g) => g.appPath !== target.appPath);
      this.j2meDeleteConfirm = false;
      this.j2meIdx = Math.min(this.j2meIdx, this.j2meGames.length);
    }
    return ok;
  }

  /** @internal */ getArcadeCatalogEntries(): (
    | { kind: 'jar'; jar: SavedJ2meGame }
    | { kind: 'cart'; cart: ArcadeCartridgeDef; cartIndex: number }
  )[] {
    return this.cb.getCartridges().map((cart, cartIndex) => ({
      kind: 'cart' as const,
      cart,
      cartIndex,
    }));
  }

  /** @internal */ launchArcadeEntry(
    entry:
      | { kind: 'jar'; jar: SavedJ2meGame }
      | { kind: 'cart'; cart: ArcadeCartridgeDef; cartIndex: number }
  ): ArcadeSound {
    if (entry.kind === 'jar') {
      this.cb.onLaunchJ2me?.(entry.jar.appPath);
      return 'score';
    }
    const isPro = this.cb.getIsPro?.() ?? false;
    if (isCartridgeProLocked(entry.cart.id, isPro)) {
      this.openProScreen('PRO REQUIRED FOR THIS GAME!');
      return 'die';
    }
    this.cb.onLaunchGame(entry.cart);
    return 'powerup';
  }

  /** @internal */ playActiveSmsTone() {
    const smsTone = NOKIA_SMS_TONES[this.smsToneIdx] || NOKIA_SMS_TONES[0];
    RetroAudioEngine.playNokiaMelody(smsTone.notes, smsTone.bpm);
  }

  /** @internal */ triggerPurchaseFailedSms(reason: string) {
    this.smsList.unshift({
      sender: 'BANK-RD8',
      title: 'PAYMENT FAILED',
      text: `DEAR USER, YOUR PURCHASE OF RETRODECK PRO COULD NOT BE COMPLETED (${reason.toUpperCase()}). PLEASE CHECK YOUR CARD & RETRY!`,
      artKey: 'SAD',
    });
    if (this.smsList.length > 10) this.smsList.pop();
    this.smsIdx = 0;
    this.smsBanner = `✉ ${tOs('smsFailedPrefix', this.lang)}`;
    this.smsBannerTimer = 5.0;
    if (this.app !== 'sms' || this.keyLocked) this.unreadSmsCount += 1;
    this.saveSmsList();
    this.playActiveSmsTone();
  }

  /** @internal */ triggerPurchaseSuccessSms(planName: string) {
    this.recordMajorSimEvent('PRO_UNLOCKED', `RETRODECK PRO (${planName.toUpperCase()})`);
    this.smsList.unshift({
      sender: 'RETRODECK-VIP',
      title: 'PRO ACTIVATED!',
      text: `CONGRATS! RETRODECK PRO (${planName.toUpperCase()}) IS NOW ACTIVE! ALL 100 CARTS, DEV VAULT & PRO THEMES UNLOCKED!`,
      artKey: 'VIP_CROWN',
    });
    if (this.smsList.length > 10) this.smsList.pop();
    this.smsIdx = 0;
    this.smsBanner = `✉ ${tOs('smsSuccessPrefix', this.lang)}`;
    this.smsBannerTimer = 5.0;
    if (this.app !== 'sms' || this.keyLocked) this.unreadSmsCount += 1;
    this.saveSmsList();
    this.playActiveSmsTone();
  }

  // AI & BYOK state
  /** @internal */ byokConfig: BYOKConfig = { ...DEFAULT_BYOK_CONFIG };
  /** @internal */ aiTab: 'chat' | 'byok' = 'chat';
  /** @internal */ byokRow = 0;
  /** @internal */ kbdTarget: 'chat' | 'key' | 'model' = 'chat';
  /** @internal */ aiPrompt = '';
  /** @internal */ aiLoading = false;
  /** @internal */ aiStatus = 'READY';
  /** @internal */ chatClearConfirm = false;
  /** @internal */ chatHistory: BYOKChatMessage[] = [];
  /** @internal */ chatLines: string[] = [
    'AI> WELCOME TO RETRODECK AI!',
    'AI> PRESS [KBD] OR [A] TO TYPE,',
    'AI> OR [RIGHT] FOR BYOK KEYS.',
  ];
  /** @internal */ chatScroll = 0;

  // Calculator state
  /** @internal */ calcR = 0;
  /** @internal */ calcC = 0;
  /** @internal */ calcDisplay = '0';
  /** @internal */ calcAcc: number | null = null;
  /** @internal */ calcOp: string | null = null;
  /** @internal */ calcFresh = true;

  // Clock / Stopwatch / Countdown Timer state
  /** @internal */ clockTab: 'clk' | 'sw' | 'cd' = 'clk';
  /** @internal */ clockFace: 'analog' | 'digital' = 'analog';
  /** @internal */ swRunning = false;
  /** @internal */ swTime = 0;
  /** @internal */ swLap = 0;
  /** @internal */ cdRunning = false;
  /** @internal */ cdPresetSec = 30;
  /** @internal */ cdRemaining = 30;
  /** @internal */ cdAlarmActive = false;

  // Nokia 3310 Composer / Music state
  /** @internal */ synthIdx = 0;
  /** @internal */ synthMode: 'pad' | 'list' = 'pad';
  /** @internal */ synthListIdx = 0;
  /** @internal */ synthClearConfirm = false;
  /** @internal */ tuneNameDraft = '';
  /** @internal */ songIdx = 0;
  /** @internal */ songs: NokiaSong[] = [
    ...NOKIA_SONGS.map((s) => ({ ...s })),
    ...DEFAULT_CUSTOM_TUNES.map((s) => ({ ...s })),
  ];
  /** @internal */ melodyPlaying = false;
  /** @internal */ melodyTimer = 0;
  /** @internal */ melodyDuration = 0;
  /** @internal */ melodyEvents: NokiaNoteEvent[] = [];

  // Pixel Paint 16x10
  /** @internal */ paintW = 16;
  /** @internal */ paintH = 10;
  /** @internal */ paintArtIdx = 0;
  /** @internal */ paintTitle = PAINT_ARTWORKS[0].title;
  /** @internal */ paintGrid: boolean[][] = [];
  /** @internal */ paintR = 4;
  /** @internal */ paintC = 7;
  /** @internal */ paintOnBar = false;
  /** @internal */ paintBarIdx = 1; // 0: ◀ ART, 1: ART ▶, 2: INV, 3: CLR

  // Nokia WAP 1.1 Browser state
  /** @internal */ wapUrl = 'https://www.metaframelabs.space/';
  /** @internal */ wapBookmarkIdx = 0;
  /** @internal */ wapLoading = false;
  /** @internal */ wapScroll = 0;
  /** @internal */ wapVisibleLines = WAP_DEFAULT_VISIBLE_LINES;
  /** @internal */ wapFetchedOnce = false;
  /** @internal */ wapLines: string[] = [
    '=== METAFRAME LABS ===',
    '// AI-NATIVE · PRIVACY-FIRST',
    "[ WE DON'T BUILD WEBSITES. ]",
    '[ WE BUILD MINDS. ]',
    'MetaFrame Labs turns data,',
    'intelligence & ideas into',
    'real-world AI products.',
    '• 7 products on Google Play',
    '• 100% privacy-first design',
    '• Mission: ideas -> products',
    '[A]: ENTER URL  [◀/▶]: SITES',
  ].flatMap((line) => wrapTextLines(line, WAP_LINE_COLUMNS));

  // Real Interactive Shell (rdsh) state
  /** @internal */ termIdx = -1;
  /** @internal */ termCwd = '/home';
  /** @internal */ termInput = '';
  /** @internal */ termScroll = 0;
  /** @internal */ termShowLogo = true;
  /** @internal */ termOut: string[] = [
    'root@retrodeck',
    '------------------',
    'OS: RetroDeck OS 1.2',
    'Kernel: 6.1.0-rd8',
    'Shell: rdsh 1.2',
    'Mem: 18KB / 64KB',
  ];

  // Setup, Wallpaper & Format Simulation state
  /** @internal */ setupIdx = 0;
  /** @internal */ setupSubPage: 'main' | 'menu_style' | 'startup_sound' = 'main';
  /** @internal */ otaChecking = false;
  /** @internal */ otaStatusMsg = '';
  /** @internal */ deviceScrollRef: React.ComponentRef<typeof ScrollView> | null = null;
  /** @internal */ deviceScrollY = 0;
  /** @internal */ menuStylePickerIdx = 0;
  /** @internal */ setupResetConfirm = false;
  /** @internal */ startupSoundId: StartupSoundId = 'auto';
  /** @internal */ startupSoundPickerIdx = 0;
  /** @internal */ xboxBladeIdx = 0;
  /** @internal */ wallpaperId = 'none';
  /** @internal */ wallpaperCustomUri: string | null = null;
  /** @internal */ wallpaperIdx = 0; // 0 = NONE, 1..20 = REAL_POSTCARDS, 21 = CUSTOM
  /** @internal */ wallpaperCustomDeleteConfirm = false;
  /** @internal */ wallpaperDimIdx = 1; // 0 = Bright, 1 = Balanced, 2 = Dark
  /** @internal */ wallpaperCleanPreview = false;
  /** @internal */ wallpaperViewMode: 'preview' | 'grid3x2' | 'grid4x3' = 'preview';
  /** @internal */ menuStyle: DesktopMenuStyle = 'dock';
  /** @internal */ formatSim: FormatSimState = createInitialFormatState();
  /** @internal */ postFormatWinStyle: PostFormatWinStyle | null = null;
  /** @internal */ postFormatWinTimer = 0;
  /** @internal */ postFormatWinExpiresAtMs: number | null = null;
  /** @internal */ postFormatWinPendingBoot = false;
  /** @internal */ postFormatWinActivationScreen = false;
  /** @internal */ postFormatWinActivationShownAtMs = 0;
  /** @internal */ postFormatTechSmsTimeout: ReturnType<typeof setTimeout> | null = null;

  // In-LCD Themes Browser state
  /** @internal */ themeIdx = 0;

  // RD App Store & Simulated Install state
  /** @internal */ installedStoreApps: OsAppId[] = [];
  /** @internal */ storeTab: 'browse' | 'installed' = 'browse';
  /** @internal */ storeIdx = 0;
  /** @internal */ storeRemoveConfirm = false;
  /** @internal */ storeDownload: StoreDownloadState | null = null;
  /** @internal */ programsIdx = 0;
  /** @internal */ winStartOpen = false;
  /** @internal */ winStartPane: 'left' | 'right' = 'left';
  /** @internal */ winStartLeftIdx = 0;
  /** @internal */ winStartRightIdx = 0;

  // RetroDeck Pro In-LCD App state
  /** @internal */ proIdx = 0; // 0: Monthly, 1: Yearly, 2: Lifetime, 3: Restore Purchases
  /** @internal */ proStatusMsg = '';
  /** @internal */ proBusy = false;

  // Nokia 3310 Phone / SMS / Profiles state
  /** @internal */ dialR = 0;
  /** @internal */ dialC = 0;
  /** @internal */ dialBuffer = '';
  /** @internal */ isNumericDeckActive = false;
  /** @internal */ callState: 'idle' | 'ringing' | 'connected' | 'info' | 'warranty' = 'idle';
  /** @internal */ warrantyPage = 0;
  /** @internal */ callTitle = '';
  /** @internal */ callSub = '';
  /** @internal */ callTimer = 0;
  /** @internal */ ringRepeatTimer = 0;
  /** @internal */ ringDuration = 0;

  /** @internal */ smsList: NokiaPicSms[] = INITIAL_PIC_MESSAGES.map((m) => ({ ...m }));
  /** @internal */ smsIdx = 0;
  /** @internal */ smsBanner = '';
  /** @internal */ smsBannerTimer = 0;
  /** @internal */ unreadSmsCount = 0;
  /** @internal */ smsSendingAi = false;
  /** @internal */ smsDeleteConfirm = false;
  /** @internal */ smsMode: 'inbox' | 'compose' = 'inbox';
  /** @internal */ smsStudioTab: 'art' | 'stamps' = 'art';
  /** @internal */ smsArtIdx = 0;
  /** @internal */ smsStampIdx = 0;
  /** @internal */ smsDraftText = '';
  /** @internal */ smsReplyTargetIdx: number | null = null;
  /** @internal */ smsContactTarget: RetroContact | null = null;
  /** @internal */ customContacts: RetroContact[] = [];
  /** @internal */ contactIdx = 0;
  /** @internal */ contactDraft = '';
  /** @internal */ contactDeleteConfirm = false;
  /** @internal */ liveAiSmsEnabled = false;
  /** @internal */ hasUserInteracted = false;
  /** @internal */ liveSmsTimer = rollAutonomousSmsIntervalSec();
  /** @internal */ liveSmsFetching = false;
  /** @internal */ personaHistories: Record<string, { role: 'user' | 'assistant'; content: string }[]> = {};
  /** @internal */ recentPersonaEvents: Record<string, string[]> = {};
  /** @internal */ simState: AutonomousSimState = {
    personas: {},
    lastActiveAtMs: Date.now(),
  };

  /** @internal */ profRow = 0;
  /** @internal */ profileIdx = 0;
  /** @internal */ ringtoneIdx = 0;
  /** @internal */ smsToneIdx = 0;
  /** @internal */ operatorIdx = 0;
  /** @internal */ torchInvert = false;

  // Device battery telemetry for OS status bar
  /** @internal */ batteryPct: number | null = null;
  /** @internal */ batteryCharging = false;
  /** @internal */ batteryPollTimer = 0;

  // Live Weather state (Open-Meteo, zero API key required)
  /** @internal */ weatherCityIdx = 0;
  /** @internal */ weatherQuery = 'Palo Alto';
  /** @internal */ weatherLoading = false;
  /** @internal */ weatherFetchedOnce = false;
  /** @internal */ weatherError = '';
  /** @internal */ weatherData: {
    city: string;
    region: string;
    country: string;
    tempC: number;
    feelsC: number;
    humidity: number;
    windKmh: number;
    code: number;
    daily: { minC: number; maxC: number; code: number }[];
  } | null = null;

  // Persistent Pixel Notepad state
  /** @internal */ notes: PixelNoteItem[] = DEFAULT_NOTES.map((n) => ({ ...n }));
  /** @internal */ noteIdx = 0;
  /** @internal */ noteDraft = '';
  /** @internal */ noteDeleteConfirm = false;

  constructor(cb: RetroDeckOSCallbacks) {
    this.cb = cb;
    this.clearCanvas();
    this.refreshBattery();
    loadBYOKConfig().then((cfg) => {
      this.byokConfig = cfg;
    });
    AsyncStorage.getItem(CLOCK_FACE_STORAGE_KEY)
      .then((val) => {
        if (val === 'analog' || val === 'digital') {
          this.clockFace = val;
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(WEATHER_CITY_STORAGE_KEY)
      .then((city) => {
        if (city && city.trim()) {
          this.weatherQuery = city.trim();
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(NOTES_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            this.notes = parsed;
          }
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(MY_TUNES_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (let i = 0; i < DEFAULT_CUSTOM_TUNES.length; i++) {
              const saved = parsed[i];
              if (saved && typeof saved.notes === 'string') {
                this.songs[NOKIA_SONGS.length + i] = {
                  title: saved.title || DEFAULT_CUSTOM_TUNES[i].title,
                  bpm: typeof saved.bpm === 'number' ? saved.bpm : 140,
                  notes: saved.notes,
                };
              }
            }
          }
        }
      })
    AsyncStorage.getItem(SMS_TONE_STORAGE_KEY)
      .then((val) => {
        const idx = val ? parseInt(val, 10) : NaN;
        if (!isNaN(idx) && idx >= 0 && idx < NOKIA_SMS_TONES.length) {
          this.smsToneIdx = idx;
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(SMS_LIST_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.smsList = parsed;
            this.smsIdx = 0;
          }
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(LIVE_AI_SMS_STORAGE_KEY)
      .then((val) => {
        if (val === '0' || val === '1') {
          this.liveAiSmsEnabled = val === '1';
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(LIVE_SMS_HISTORY_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            this.personaHistories = parsed;
          }
        }
      })
      .catch(() => {});
    simNotificationService.init().catch(() => {});
    loadAutonomousSimState().then((savedSim) => {
      if (savedSim) {
        const prevActive = savedSim.lastActiveAtMs;
        this.simState = savedSim;
        setTimeout(() => {
          this.syncScheduledNotifications(prevActive).catch(() => {});
        }, 1800);
      } else {
        simNotificationService.cancelPendingAsync().catch(() => {});
      }
    });
    i18nService.hydrate().then((val) => {
      this.lang = val;
      if (this.chatHistory.length === 0 && this.chatLines.length <= 3) {
        this.chatLines = [
          tOs('aiWelcome1', val),
          tOs('aiWelcome2', val),
          tOs('aiWelcome3', val),
        ];
      }
    });
    AsyncStorage.getItem(CONTACTS_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.customContacts = parsed;
          }
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(WALLPAPER_STORAGE_KEY)
      .then((savedId) => {
        if (savedId && (savedId === 'none' || savedId === 'custom' || REAL_POSTCARDS.some((p) => p.id === savedId))) {
          this.wallpaperId = savedId;
          if (savedId === 'custom') {
            this.wallpaperIdx = REAL_POSTCARDS.length + 1;
          } else {
            const foundIdx = REAL_POSTCARDS.findIndex((p) => p.id === savedId);
            this.wallpaperIdx = foundIdx >= 0 ? foundIdx + 1 : 0;
          }
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(WALLPAPER_CUSTOM_URI_KEY)
      .then((savedUri) => {
        if (savedUri) {
          this.wallpaperCustomUri = savedUri;
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(WALLPAPER_DIM_STORAGE_KEY)
      .then((rawDim) => {
        const d = rawDim ? parseInt(rawDim, 10) : NaN;
        if (!isNaN(d) && d >= 0 && d < WALLPAPER_DIM_OPACITIES.length) {
          this.wallpaperDimIdx = d;
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(MENU_STYLE_STORAGE_KEY)
      .then((savedStyle) => {
        if (savedStyle && DESKTOP_MENU_STYLES.includes(savedStyle as DesktopMenuStyle)) {
          this.menuStyle = savedStyle as DesktopMenuStyle;
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(STARTUP_SOUND_STORAGE_KEY)
      .then((savedSound) => {
        if (savedSound && STARTUP_SOUND_OPTIONS.some((s) => s.id === savedSound)) {
          this.startupSoundId = savedSound as StartupSoundId;
          const idx = STARTUP_SOUND_OPTIONS.findIndex((s) => s.id === savedSound);
          this.startupSoundPickerIdx = idx >= 0 ? idx : 0;
        }
      })
      .catch(() => {});
    AsyncStorage.getItem(INSTALLED_APPS_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.installedStoreApps = parsed.filter(
              (id): id is OsAppId => typeof id === 'string' && STORE_APP_IDS.includes(id as OsAppId)
            );
            this.clampDeskIdx();
          }
        }
      })
      .catch(() => {});
  }

  /** @internal */ getVisibleDesktopIcons(): DesktopIcon[] {
    if (isWinUiActive(this) && getWinVariant(this) !== 'win8') {
      const findIcon = (id: OsAppId, fallbackLabel: string, fallbackIcon: DesktopIcon['icon']): DesktopIcon =>
        DESKTOP_ICONS.find((item) => item.id === id) || { id, label: fallbackLabel, icon: fallbackIcon };
      return [
        { id: 'programs', label: 'PROGRAMS', icon: 'folder-open' },
        findIcon('arcade', 'GAMES', 'game-controller'),
        findIcon('store', 'STORE', 'storefront'),
        findIcon('setup', 'SETTINGS', 'settings'),
      ];
    }
    return DESKTOP_ICONS.filter(
      (item) => !STORE_APP_IDS.includes(item.id) || this.installedStoreApps.includes(item.id)
    );
  }

  /** @internal */ getWinStartLeftItems(): DesktopIcon[] {
    const winDesktopIds: OsAppId[] = ['programs', 'arcade', 'store', 'setup'];
    return DESKTOP_ICONS.filter(
      (item) =>
        !winDesktopIds.includes(item.id) &&
        (!STORE_APP_IDS.includes(item.id) || this.installedStoreApps.includes(item.id))
    );
  }

  /** @internal */ getWinStartRightItems(): DesktopIcon[] {
    const findIcon = (id: OsAppId, fallbackLabel: string, fallbackIcon: DesktopIcon['icon']): DesktopIcon =>
      DESKTOP_ICONS.find((item) => item.id === id) || { id, label: fallbackLabel, icon: fallbackIcon };
    return [
      { id: 'programs', label: 'PROGRAMS', icon: 'folder-open' },
      findIcon('arcade', 'GAMES', 'game-controller'),
      findIcon('store', 'STORE', 'storefront'),
      findIcon('format', 'MY PC [C:]', 'disc'),
      findIcon('setup', 'SETTINGS', 'settings'),
    ];
  }

  /** @internal */ getProgramsFolderItems(): DesktopIcon[] {
    const startLeft = this.getWinStartLeftItems();
    const storeIcon = DESKTOP_ICONS.find((item) => item.id === 'store');
    const list: DesktopIcon[] = [...startLeft];
    if (storeIcon) list.push(storeIcon);
    return list;
  }

  /** @internal */ isStoreAppInstalled(id: OsAppId): boolean {
    return !STORE_APP_IDS.includes(id) || this.installedStoreApps.includes(id);
  }

  /** @internal */ clampDeskIdx() {
    const count = this.getVisibleDesktopIcons().length;
    if (count <= 0) {
      this.deskIdx = 0;
    } else if (this.deskIdx >= count) {
      this.deskIdx = count - 1;
    } else if (this.deskIdx < 0) {
      this.deskIdx = 0;
    }
  }

  /** @internal */ launchDesktopApp(targetApp: OsAppId): ArcadeSound {
    this.winStartOpen = false;
    if (targetApp === 'wallpapers') {
      this.openWallpaperGallery();
      return 'score';
    }
    if (targetApp === 'format') {
      openFormatSimulator(this, 0, false);
      return 'explode';
    }
    if (targetApp === 'store') {
      this.app = 'store';
      this.storeRemoveConfirm = false;
      return 'score';
    }
    if (targetApp === 'programs') {
      this.app = 'programs';
      this.programsIdx = 0;
      return 'score';
    }
    this.app = targetApp;
    if (targetApp === 'ai') {
      this.kbdTarget = 'chat';
    }
    if (targetApp === 'wap' && !this.wapFetchedOnce) {
      this.wapFetchedOnce = true;
      this.fetchWapPage(this.wapUrl);
    }
    if (targetApp === 'radio') {
      somaRadioService.fetchNowPlaying();
    }
    if (targetApp === 'weather' && !this.weatherFetchedOnce) {
      this.weatherFetchedOnce = true;
      this.fetchWeather(this.weatherQuery);
    }
    if (targetApp === 'notes') {
      this.noteDeleteConfirm = false;
    }
    if (targetApp === 'sms') {
      this.smsDeleteConfirm = false;
      this.unreadSmsCount = 0;
    }
    if (targetApp === 'j2me' || targetApp === 'arcade') {
      this.j2meDeleteConfirm = false;
      this.refreshJ2meGames();
    }
    return 'score';
  }

  /** @internal */ setStartupSound(next: StartupSoundId) {
    if (isStartupSoundProLocked(next, this.cb.getIsPro?.() ?? false)) return;
    this.startupSoundId = next;
    const idx = STARTUP_SOUND_OPTIONS.findIndex((s) => s.id === next);
    this.startupSoundPickerIdx = idx >= 0 ? idx : 0;
    AsyncStorage.setItem(STARTUP_SOUND_STORAGE_KEY, next).catch(() => {});
  }

  /** @internal */ setMenuStyle(next: DesktopMenuStyle): boolean {
    if (isMenuStyleProLocked(next, this.cb.getIsPro?.() ?? false)) return false;
    if (DESKTOP_MENU_STYLES.includes(next)) {
      this.menuStyle = next;
      AsyncStorage.setItem(MENU_STYLE_STORAGE_KEY, next).catch(() => {});
      return true;
    }
    return false;
  }

  /** @internal */ cycleMenuStyle(delta = 1) {
    const n = DESKTOP_MENU_STYLES.length;
    let idx = DESKTOP_MENU_STYLES.indexOf(this.menuStyle);
    for (let step = 0; step < n; step++) {
      idx = (idx + delta + n) % n;
      if (this.setMenuStyle(DESKTOP_MENU_STYLES[idx])) return;
    }
  }

  /** @internal */ getActiveWallpaper(): { id: string; title: string; image: any; isCustom?: boolean } | null {
    if (!this.wallpaperId || this.wallpaperId === 'none') return null;
    if (this.wallpaperId === 'custom' && this.wallpaperCustomUri) {
      return {
        id: 'custom',
        title: this.lang === 'tr' ? 'GALERİ RESMİ' : 'GALLERY PHOTO',
        image: { uri: this.wallpaperCustomUri },
        isCustom: true,
      };
    }
    return REAL_POSTCARDS.find((p) => p.id === this.wallpaperId) || null;
  }

  /** @internal */ getWallpaperDimOpacity(): number {
    return WALLPAPER_DIM_OPACITIES[this.wallpaperDimIdx] ?? 0.44;
  }

  /** @internal */ setWallpaperById(nextId: string): boolean {
    if (isWallpaperProLocked(nextId, this.cb.getIsPro?.() ?? false)) {
      this.openProScreen(nextId === 'custom' ? 'CUSTOM WALLPAPERS REQUIRE PRO!' : 'PRO REQUIRED FOR THIS WALLPAPER!');
      return false;
    }
    const valid = nextId === 'none' || nextId === 'custom' || REAL_POSTCARDS.some((p) => p.id === nextId);
    this.wallpaperId = valid ? nextId : 'none';
    if (this.wallpaperId === 'custom') {
      this.wallpaperIdx = REAL_POSTCARDS.length + 1;
    } else {
      const idx = REAL_POSTCARDS.findIndex((p) => p.id === this.wallpaperId);
      this.wallpaperIdx = idx >= 0 ? idx + 1 : 0;
    }
    AsyncStorage.setItem(WALLPAPER_STORAGE_KEY, this.wallpaperId).catch(() => {});
    return true;
  }

  /** @internal */ setCustomWallpaperUri(uri: string) {
    this.wallpaperCustomUri = uri;
    this.wallpaperId = 'custom';
    this.wallpaperIdx = REAL_POSTCARDS.length + 1;
    this.wallpaperCustomDeleteConfirm = false;
    AsyncStorage.setItem(WALLPAPER_CUSTOM_URI_KEY, uri).catch(() => {});
    AsyncStorage.setItem(WALLPAPER_STORAGE_KEY, 'custom').catch(() => {});
  }

  /** @internal */ removeCustomWallpaper() {
    this.wallpaperCustomUri = null;
    this.wallpaperCustomDeleteConfirm = false;
    if (this.wallpaperId === 'custom') {
      this.wallpaperId = 'none';
      this.wallpaperIdx = 0;
      AsyncStorage.setItem(WALLPAPER_STORAGE_KEY, 'none').catch(() => {});
    }
    AsyncStorage.removeItem(WALLPAPER_CUSTOM_URI_KEY).catch(() => {});
    this.smsBanner = this.lang === 'tr' ? '[X] Özel duvar kağıdı silindi' : '[X] Custom wallpaper removed';
    this.smsBannerTimer = 2.5;
    this.cb.onPlaySound?.('explode');
  }

  /** @internal */ async pickAndCropCustomWallpaper() {
    if (!(this.cb.getIsPro?.() ?? false)) {
      this.openProScreen('CUSTOM WALLPAPERS REQUIRE PRO!');
      this.cb.onPlaySound?.('die');
      return;
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ImagePicker = require('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        this.smsBanner = this.lang === 'tr' ? '[!] Galeri izni gerekli' : '[!] Gallery permission needed';
        this.smsBannerTimer = 2.5;
        this.cb.onPlaySound?.('die');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions?.Images ?? 'images',
        allowsEditing: true,
        aspect: [4, 3], // Perfect 4:3 fit for RetroDeck OS display
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]?.uri) {
        this.setCustomWallpaperUri(result.assets[0].uri);
        this.smsBanner = this.lang === 'tr' ? '[✓] Duvar kağıdı ayarlandı' : '[✓] Wallpaper updated';
        this.smsBannerTimer = 2.5;
        this.cb.onPlaySound?.('powerup');
      }
    } catch {
      this.smsBanner = this.lang === 'tr' ? '[!] Resim seçilemedi' : '[!] Failed to pick image';
      this.smsBannerTimer = 2.5;
      this.cb.onPlaySound?.('die');
    }
  }

  /** @internal */ cycleWallpaper(delta: number) {
    const total = REAL_POSTCARDS.length + 2; // 0 = none, 1..20 = scenes, 21 = custom
    const curIdx =
      this.wallpaperId === 'none'
        ? 0
        : this.wallpaperId === 'custom'
        ? REAL_POSTCARDS.length + 1
        : Math.max(0, REAL_POSTCARDS.findIndex((p) => p.id === this.wallpaperId) + 1);
    const isPro = this.cb.getIsPro?.() ?? false;
    let nextIdx = curIdx;
    for (let step = 0; step < total; step++) {
      nextIdx = (nextIdx + delta + total) % total;
      const nextId =
        nextIdx === 0
          ? 'none'
          : nextIdx === REAL_POSTCARDS.length + 1
          ? 'custom'
          : REAL_POSTCARDS[nextIdx - 1].id;
      if (!isWallpaperProLocked(nextId, isPro)) {
        this.setWallpaperById(nextId);
        return;
      }
    }
  }

  /** @internal */ cycleWallpaperDim(delta = 1) {
    const total = WALLPAPER_DIM_OPACITIES.length;
    this.wallpaperDimIdx = (this.wallpaperDimIdx + delta + total) % total;
    AsyncStorage.setItem(WALLPAPER_DIM_STORAGE_KEY, String(this.wallpaperDimIdx)).catch(() => {});
  }

  /** @internal */ openWallpaperGallery() {
    if (this.wallpaperId === 'custom') {
      this.wallpaperIdx = REAL_POSTCARDS.length + 1;
    } else {
      const idx = REAL_POSTCARDS.findIndex((p) => p.id === this.wallpaperId);
      this.wallpaperIdx = idx >= 0 ? idx + 1 : 0;
    }
    this.wallpaperCleanPreview = false;
    this.cb.onRequestKeyboard?.(false);
    this.app = 'wallpapers';
  }

  /** @internal */ cycleWallpaperViewMode() {
    const modes: ('preview' | 'grid3x2' | 'grid4x3')[] = ['preview', 'grid3x2', 'grid4x3'];
    const cur = modes.indexOf(this.wallpaperViewMode);
    this.wallpaperViewMode = modes[(cur + 1) % modes.length];
    this.wallpaperCleanPreview = false;
  }

  /** @internal */ saveCustomContacts() {
    AsyncStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(this.customContacts)).catch(() => {});
  }

  /** @internal */ getAllContacts(): RetroContact[] {
    const builtIn = DEFAULT_CONTACTS_BY_LANG[this.lang] || DEFAULT_CONTACTS_BY_LANG.en;
    return [...this.customContacts, ...builtIn];
  }

  /** @internal */ setLang(next: RetroLang) {
    this.lang = next === 'tr' ? 'tr' : 'en';
    i18nService.setLang(this.lang, true);
  }

  /** @internal */ toggleLang() {
    const next = i18nService.toggleLang();
    this.lang = next;
  }

  /** @internal */ savePersonaHistories() {
    AsyncStorage.setItem(LIVE_SMS_HISTORY_STORAGE_KEY, JSON.stringify(this.personaHistories)).catch(() => {});
  }

  /** @internal */ toggleLiveAiSms() {
    this.liveAiSmsEnabled = !this.liveAiSmsEnabled;
    if (this.liveAiSmsEnabled) {
      this.liveSmsTimer = rollAutonomousSmsIntervalSec();
      simNotificationService.ensurePermissionsOnInteraction().catch(() => {});
    } else {
      simNotificationService.cancelPendingAsync().catch(() => {});
    }
    AsyncStorage.setItem(LIVE_AI_SMS_STORAGE_KEY, this.liveAiSmsEnabled ? '1' : '0').catch(() => {});
  }

  /** Starts the 4-8 min autonomous SMS clock only AFTER the user's first interaction */
  public markUserInteraction() {
    if (!this.hasUserInteracted) {
      this.hasUserInteracted = true;
      this.liveSmsTimer = rollAutonomousSmsIntervalSec();
      if (this.liveAiSmsEnabled) {
        simNotificationService.ensurePermissionsOnInteraction().catch(() => {});
      }
    }
    this.simState.lastActiveAtMs = Date.now();
  }

  /** Records major console events (High Score, Pro unlock, Format Sim) so personas can shift mood & react */
  public recordMajorSimEvent(
    type: 'HIGH_SCORE' | 'PRO_UNLOCKED' | 'LATE_NIGHT' | 'FORMAT_COMPLETE',
    detail: string
  ) {
    this.simState.lastOsEvent = { type, detail, atMs: Date.now() };
    saveAutonomousSimState(this.simState);
  }

  public openFormatSim(presetIdx = 0, skipToConfirm = false) {
    openFormatSimulator(this, presetIdx, skipToConfirm);
  }

  public clearPostFormatWinTheme() {
    clearPostFormatWinTheme(this);
  }

  public syncWinTrialTimer(nowMs = Date.now(), isAppActive = true): boolean {
    return syncPostFormatWinTimer(this, nowMs, isAppActive);
  }

  public dismissWinActivation(bypassGuard = false, nowMs = Date.now()): boolean {
    return dismissPostFormatWinActivation(this, nowMs, bypassGuard);
  }

  /** Persists timestamp & schedules local Android/iOS simulated SMS notifications when backgrounded */
  public onAppBackgrounded() {
    this.simState.lastActiveAtMs = Date.now();
    saveAutonomousSimState(this.simState);
    simNotificationService
      .scheduleBackgroundSimBatch({
        enabled: this.liveAiSmsEnabled,
        simState: this.simState,
        lang: this.lang,
        personaHistories: this.personaHistories,
        recentInboxTexts: this.smsList.slice(0, 8).map((m) => m.text),
      })
      .catch(() => {});
  }

  /** Reconciles delivered OS tray notifications (or runs fallback catch-up) when returning */
  public onAppForegrounded() {
    const nowMs = Date.now();
    const prevMs = this.simState.lastActiveAtMs;
    this.simState.lastActiveAtMs = nowMs;
    saveAutonomousSimState(this.simState);
    this.syncWinTrialTimer(nowMs, true);
    this.syncScheduledNotifications(prevMs).catch(() => {});
  }

  /** Opens Nokia 3310 SMS inbox directly on the exact simulated message tapped in the OS tray */
  public async openFromSimNotificationTap(tappedQueueId?: string) {
    await this.syncScheduledNotifications(this.simState.lastActiveAtMs, tappedQueueId);
    this.hasUserInteracted = true;
    this.keyLocked = false;
    this.unlockStage = false;
    this.idleTimer = 0;
    this.app = 'sms';
    this.smsMode = 'inbox';
    this.smsIdx = 0;
    this.unreadSmsCount = 0;
    this.cb.onPlaySound?.('powerup');
  }

  /** @internal */ commitDeliveredSimItems(items: ScheduledSimSmsItem[]) {
    if (items.length === 0) return;
    for (const item of items) {
      const dt = new Date(item.deliverAtMs);
      const hh = String(dt.getHours()).padStart(2, '0');
      const mm = String(dt.getMinutes()).padStart(2, '0');

      const prevHist = this.personaHistories[item.personaId] || [];
      this.personaHistories[item.personaId] = [
        ...prevHist,
        { role: 'assistant' as const, content: item.text },
      ].slice(-12);

      const pState = getOrCreatePersonaState(this.simState, item.personaId);
      const isSocial = ['kanka', 'anne', 'patron', 'flort'].includes(item.personaId);
      pState.mood = item.mood;
      if (item.trigger === 'UNANSWERED_NUDGE') {
        pState.unansweredCount += 1;
        pState.awaitingReply = isSocial && pState.unansweredCount < 2;
      } else {
        pState.unansweredCount = 0;
        pState.awaitingReply = isSocial;
      }
      pState.lastMessageText = item.text;
      pState.lastSentAtMs = item.deliverAtMs;

      this.smsList.unshift({
        sender: item.sender,
        title: `SIM•${item.tag}`,
        text: item.text,
        artKey: 'SMILE',
        isLivePersona: true,
        isSimulated: true,
        personaId: item.personaId,
        timestamp: `${hh}:${mm}`,
        mood: item.moodBadge,
      });
      if (this.smsList.length > 25) this.smsList.pop();
      if (this.app !== 'sms' || this.keyLocked) {
        this.unreadSmsCount += 1;
      }
    }

    const latest = items[items.length - 1];
    this.smsIdx = 0;
    this.smsBanner = `✉ [SIM] ${tOs('smsNewBanner', this.lang)}: ${latest.sender}`;
    this.smsBannerTimer = 4.5;
    this.liveSmsTimer = rollAutonomousSmsIntervalSec();
    this.simState.lastActiveAtMs = Date.now();
    this.savePersonaHistories();
    this.saveSmsList();
    saveAutonomousSimState(this.simState);
    this.playActiveSmsTone();
  }

  /** @internal */ async syncScheduledNotifications(prevActiveMs: number, tappedQueueId?: string) {
    const { delivered, hadScheduledQueue } =
      await simNotificationService.reconcileDeliveredQueueAsync(tappedQueueId);
    if (delivered.length > 0) {
      this.hasUserInteracted = true;
      this.commitDeliveredSimItems(delivered);
      return;
    }
    if (!hadScheduledQueue) {
      this.handleBackgroundCatchUp(prevActiveMs);
    }
  }

  /** @internal */ handleBackgroundCatchUp(prevActiveMs: number) {
    if (!this.liveAiSmsEnabled || !prevActiveMs) return;
    const elapsedSec = (Date.now() - prevActiveMs) / 1000;
    if (elapsedSec < 300) return;
    this.hasUserInteracted = true;
    const catchUpCount = elapsedSec >= 1200 ? 2 : 1;
    this.triggerLivePersonaSms();
    if (catchUpCount > 1) {
      setTimeout(() => {
        if (this.liveAiSmsEnabled) this.triggerLivePersonaSms();
      }, 3200);
    }
    this.liveSmsTimer = rollAutonomousSmsIntervalSec();
  }

  /** @internal */ async triggerLivePersonaSms(
    forcedPersonaId?: string,
    userReply?: string,
    customContact?: RetroContact,
    replyingToText?: string
  ): Promise<boolean> {
    return triggerLivePersonaSmsImpl(this, forcedPersonaId, userReply, customContact, replyingToText);
  }

  /** @internal */ saveSmsList() {
    AsyncStorage.setItem(SMS_LIST_STORAGE_KEY, JSON.stringify(this.smsList)).catch(() => {});
  }

  /** @internal */ isCustomTune(idx = this.songIdx): boolean {
    return idx >= NOKIA_SONGS.length;
  }

  /** @internal */ saveCustomTunes() {
    const custom = this.songs.slice(NOKIA_SONGS.length);
    AsyncStorage.setItem(MY_TUNES_STORAGE_KEY, JSON.stringify(custom)).catch(() => {});
  }

  /** @internal */ toggleClockFace() {
    this.clockFace = this.clockFace === 'analog' ? 'digital' : 'analog';
    AsyncStorage.setItem(CLOCK_FACE_STORAGE_KEY, this.clockFace).catch(() => {});
  }

  /** @internal */ async refreshBattery() {
    try {
      const state = await Battery.getPowerStateAsync();
      if (typeof state.batteryLevel === 'number' && state.batteryLevel >= 0 && state.batteryLevel <= 1) {
        this.batteryPct = Math.round(state.batteryLevel * 100);
      } else {
        this.batteryPct = null;
      }
      this.batteryCharging =
        state.batteryState === Battery.BatteryState.CHARGING ||
        state.batteryState === Battery.BatteryState.FULL;
    } catch {
      this.batteryPct = null;
      this.batteryCharging = false;
    }
  }

  /** @internal */ clearCanvas(blank = false) {
    if (blank) {
      this.paintTitle = 'BLANK CANVAS';
      this.paintGrid = Array.from({ length: this.paintH }, () =>
        Array(this.paintW).fill(false)
      );
      return;
    }
    const art = PAINT_ARTWORKS[this.paintArtIdx] || PAINT_ARTWORKS[0];
    this.paintTitle = art.title;
    this.paintGrid = Array.from({ length: this.paintH }, (_, r) =>
      Array.from({ length: this.paintW }, (_, c) => art.rows[r]?.[c] === '#')
    );
  }

  public init() {
    this.reset();
  }

  public resetSettingsToDefaults(): void {
    this.clearPostFormatWinTheme?.();
    this.menuStyle = 'dock';
    this.wallpaperId = 'none';
    this.wallpaperIdx = 0;
    this.wallpaperDimIdx = 0;
    this.startupSoundId = 'auto';
    this.clockFace = 'analog';
    this.liveAiSmsEnabled = false;
    this.setupResetConfirm = false;
    AsyncStorage.multiRemove([
      MENU_STYLE_STORAGE_KEY,
      WALLPAPER_STORAGE_KEY,
      WALLPAPER_DIM_STORAGE_KEY,
      STARTUP_SOUND_STORAGE_KEY,
      CLOCK_FACE_STORAGE_KEY,
      LIVE_AI_SMS_STORAGE_KEY,
    ]).catch(() => {});
    this.cb.onResetConsoleSettings?.();
    this.smsBanner = tOs('setupResetDone', this.lang);
    this.smsBannerTimer = 2.8;
  }

  public reset() {
    if (this.postFormatWinActivationScreen) {
      this.dismissWinActivation(true);
      return;
    }
    this.app = 'boot';
    this.bootTimer = 0;
    this.bootChimePlayed = false;
    this.deskIdx = 0;
    this.winStartOpen = false;
    this.keyLocked = false;
    this.unlockStage = false;
    this.idleTimer = 0;
    this.prevA = false;
    this.prevB = false;
  }

  public openProScreen(statusMsg = '') {
    this.app = 'pro';
    this.proIdx = 0;
    this.proStatusMsg = statusMsg;
    this.keyLocked = false;
    this.unlockStage = false;
    this.idleTimer = 0;
    this.prevA = true;
    this.prevB = true;
    this.cb.onRequestKeyboard?.(false);
  }

  public goDesktop() {
    this.app = 'desktop';
    this.winStartOpen = false;
    this.keyLocked = false;
    this.unlockStage = false;
    this.idleTimer = 0;
    this.prevA = true;
    this.prevB = true;
    this.melodyPlaying = false;
    this.cdAlarmActive = false;
    RetroAudioEngine.stopNokiaMelody();
    this.cb.onRequestKeyboard?.(false);
  }

  public getCurrentTitle(): string {
    if (this.postFormatWinActivationScreen) return 'WINDOWS ACTIVATION';
    if (this.keyLocked) return tOs('titleKeyguard', this.lang);
    if (this.app === 'boot') return tOs('titleBoot', this.lang);
    if (this.app === 'desktop') return tOs('titleDesktop', this.lang);
    if (this.app === 'radio') {
      const ch = somaRadioService.getChannel();
      return `FM ${ch.freq} // ${ch.name}`;
    }
    if (this.app === 'synth') return tOs('titleSynth', this.lang);
    if (this.app === 'sms') return tOs('titleSms', this.lang);
    if (this.app === 'wap') return tOs('titleWap', this.lang);
    if (this.app === 'wallpapers') return tOs('titleWallpapers', this.lang);
    if (this.app === 'format') return tOs('titleFormat', this.lang);
    if (this.app === 'store') return tOs('titleStore', this.lang);
    if (this.app === 'programs') return tOs('titlePrograms', this.lang);
    if (this.app === 'j2me') return 'J2ME // RUNTIME INFO';
    if (this.app === 'device') return this.lang === 'tr' ? 'CIHAZ HAKKINDA' : 'ABOUT THIS DEVICE';
    if (this.app === 'ai') {
      const meta = getProviderMeta(this.byokConfig.activeProvider);
      return `RD-AI // ${meta.shortName}`;
    }
    return `RD-OS // ${this.app.toUpperCase()}`;
  }

  public getControlsHint(): string {
    return getControlsHintImpl(this);
  }

  public getKeyboardBinding(): {
    targetLabel: string;
    value: string;
    placeholder: string;
    secure: boolean;
  } {
    return getKeyboardBindingImpl(this);
  }

  public setKeyboardText(next: string) {
    setKeyboardTextImpl(this, next);
  }

  public submitKeyboard() {
    submitKeyboardImpl(this);
  }

  /** @internal */ executePhoneKey(k: string): ArcadeSound | null {
    return executePhoneKeyImpl(this, k);
  }

  public setNumericDeckActive(active: boolean) {
    this.isNumericDeckActive = active;
  }

  public pressNavDir(dir: 'up' | 'down' | 'left' | 'right') {
    this.idleTimer = 0;
    if (dir === 'left' || dir === 'right') {
      this.multiTapKey = null;
      this.multiTapIdx = 0;
      this.multiTapLastAt = 0;
    }
    this.prevUp = false;
    this.prevDown = false;
    this.prevLeft = false;
    this.prevRight = false;
    this.moveCd = 0;
    const s = this.update(
      {
        up: dir === 'up',
        down: dir === 'down',
        left: dir === 'left',
        right: dir === 'right',
        a: false,
        b: false,
      },
      1 / 60
    );
    if (s) this.cb.onPlaySound?.(s);
  }

  public pressNumericKey(key: string) {
    pressNumericKeyImpl(this, key);
  }

  public triggerPressA() {
    this.idleTimer = 0;
    this.prevA = false;
    const s = this.update(
      { up: false, down: false, left: false, right: false, a: true, b: false },
      1 / 60
    );
    this.prevA = false;
    if (s) this.cb.onPlaySound?.(s);
  }

  /** @internal */ appendChatLines(prefix: string, text: string) {
    const wrapped = wrapTextLines(`${prefix} ${text}`, 33);
    this.chatLines.push(...wrapped);
    if (this.chatLines.length > 60) {
      this.chatLines = this.chatLines.slice(this.chatLines.length - 60);
    }
    this.chatScroll = Math.max(0, this.chatLines.length - 11);
  }

  /** @internal */ executeAiActions(rawReply: string): { displayText: string; actionLogs: string[] } {
    return executeAiActionsImpl(this, rawReply);
  }

  /** @internal */ clearAiChat() {
    this.chatHistory = [];
    this.chatLines = [
      tOs('aiCleared1', this.lang),
      tOs('aiCleared2', this.lang),
    ];
    this.chatScroll = 0;
    this.aiStatus = tOs('cleared', this.lang);
    this.chatClearConfirm = false;
  }

  /** @internal */ async sendAiMessage() {
    return sendAiMessageImpl(this);
  }

  /** Sends a Nokia 3310 Picture Message to Groq / Active BYOK AI and receives a Picture SMS back! */
  /** @internal */ async sendPictureSmsToAi() {
    return sendPictureSmsToAiImpl(this);
  }

  /** @internal */ async fetchWapPage(rawUrl: string) {
    return fetchWapPageImpl(this, rawUrl);
  }

  /** @internal */ saveNotes() {
    AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(this.notes)).catch(() => {});
  }

  /** @internal */ async fetchWeather(rawCity: string) {
    return fetchWeatherImpl(this, rawCity);
  }

  /** @internal */ cycleProvider(delta: number) {
    const idx = BYOK_PROVIDERS.findIndex((p) => p.id === this.byokConfig.activeProvider);
    const nextIdx = (idx + delta + BYOK_PROVIDERS.length) % BYOK_PROVIDERS.length;
    this.byokConfig = {
      ...this.byokConfig,
      activeProvider: BYOK_PROVIDERS[nextIdx].id,
    };
    saveBYOKConfig(this.byokConfig);
  }

  public update(input: ArcadeInput, dt: number): ArcadeSound | null {
    return updateOsFrameImpl(this, input, dt);
  }

  /** @internal */ pressCalcKey(k: string) {
    if (k === 'DEL') {
      if (this.calcFresh) return;
      this.calcDisplay =
        this.calcDisplay.length > 1 ? this.calcDisplay.slice(0, -1) : '0';
      return;
    }
    if (k === 'C') {
      this.calcDisplay = '0';
      this.calcAcc = null;
      this.calcOp = null;
      this.calcFresh = true;
      return;
    }
    if (k === '%') {
      const cur = parseFloat(this.calcDisplay);
      if (!Number.isNaN(cur)) {
        const res = Number((cur / 100).toPrecision(10));
        this.calcDisplay = String(res).slice(0, 12);
        this.calcFresh = true;
      }
      return;
    }
    if (k === '.' && !this.calcDisplay.includes('.')) {
      this.calcDisplay += '.';
      this.calcFresh = false;
      return;
    }
    if (k === '00' || '0123456789'.includes(k)) {
      if (this.calcFresh || this.calcDisplay === '0') {
        this.calcDisplay = k === '00' ? '0' : k;
        this.calcFresh = false;
      } else if (this.calcDisplay.length < 9) {
        this.calcDisplay += k;
      }
      return;
    }
    const cur = parseFloat(this.calcDisplay) || 0;
    if (k === '=') {
      if (this.calcAcc !== null && this.calcOp) {
        let res = cur;
        if (this.calcOp === '+') res = this.calcAcc + cur;
        else if (this.calcOp === '-') res = this.calcAcc - cur;
        else if (this.calcOp === '*') res = this.calcAcc * cur;
        else if (this.calcOp === '/') res = cur !== 0 ? this.calcAcc / cur : 0;
        this.calcDisplay = String(Number(res.toFixed(4))).slice(0, 10);
        this.calcAcc = null;
        this.calcOp = null;
        this.calcFresh = true;
      }
      return;
    }
    this.calcAcc = cur;
    this.calcOp = k;
    this.calcFresh = true;
  }

  /** @internal */ pushTermLines(lines: string[], showLogo = false) {
    pushTermLinesImpl(this, lines, showLogo);
  }

  /** @internal */ execTermCmd(rawCmd: string): ArcadeSound {
    return execTermCmdImpl(this, rawCmd);
  }

  public getStats(): ArcadeStats {
    return {
      score: 0,
      highScore: 0,
      lives: 0,
      level: 1,
      gameOver: false,
    };
  }

  /** @internal */ formatClock(): string {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  public renderEntities(palette: RetroPalette): React.ReactNode {
    const fg = this.torchInvert ? palette.screenBg : palette.pixelOn;
    const bg = this.torchInvert ? palette.pixelOn : palette.screenBg;

    if (this.postFormatWinActivationScreen) {
      return renderWinActivationScreen(this);
    }

    if (this.app === 'boot') {
      if (this.postFormatWinStyle) {
        return renderWinPostFormatBoot(this);
      }
      return renderBootScreen(this, fg, bg);
    }

    // Dynamic Lock Screen adapted to active menu style / theme
    if (this.keyLocked) {
      return renderLockScreen(this, fg, bg);
    }

    const isPureWallPreview =
      this.app === 'wallpapers' && this.wallpaperCleanPreview;
    const isFullCustomDesktop =
      this.app === 'desktop' && (this.menuStyle === 'macos' || this.menuStyle === 'nexus_os');

    return (
      <View style={[styles.container, { backgroundColor: bg }]}>
        {/* OS Top Status Bar (hidden during pure wallpaper preview and full-screen custom desktops) */}
        {!isPureWallPreview && !isFullCustomDesktop && (
          (this.postFormatWinStyle || this.menuStyle === 'windows' || this.menuStyle === 'windows_7' || this.menuStyle === 'windows_8') ? (
            renderWinPostFormatTopBar(this)
          ) : (
            <View style={[styles.osBar, { borderBottomColor: fg, backgroundColor: fg }]}>
              {this.app === 'desktop' ? (
                renderStatusLeft(this, bg)
              ) : (
                <Text style={[styles.osBarTxt, { color: bg }]}>{`< ${this.app.toUpperCase()}`}</Text>
              )}
              <Text style={[styles.osBarTxt, { color: bg }]}>{this.formatClock()}</Text>
              {renderStatusRight(this, bg)}
            </View>
          )
        )}

        {/* Body */}
        <View style={styles.osBody}>
          {this.app === 'desktop' && renderDesktop(this, fg, bg)}
          {this.app === 'arcade' && renderArcadeBrowser(this, fg, bg)}
          {this.app === 'radio' && renderRadio(this, fg, bg)}
          {this.app === 'ai' && renderAiApp(this, fg, bg)}
          {this.app === 'wap' && renderWap(this, fg, bg)}
          {this.app === 'synth' && renderSynth(this, fg, bg)}
          {this.app === 'phone' && renderPhone(this, fg, bg)}
          {this.app === 'contacts' && renderContacts(this, fg, bg)}
          {this.app === 'sms' && renderSms(this, fg, bg)}
          {this.app === 'profiles' && renderProfiles(this, fg, bg)}
          {this.app === 'calc' && renderCalc(this, fg, bg)}
          {this.app === 'clock' && renderClock(this, fg, bg)}
          {this.app === 'paint' && renderPaint(this, fg, bg)}
          {this.app === 'weather' && renderWeather(this, fg, bg)}
          {this.app === 'notes' && renderNotes(this, fg, bg)}
          {this.app === 'stats' && renderStats(this, fg, bg)}
          {this.app === 'term' && renderTerm(this, fg, bg)}
          {this.app === 'setup' && renderSetup(this, fg, bg)}
          {this.app === 'wallpapers' && renderWallpapers(this, fg, bg)}
          {this.app === 'format' && renderFormatApp(this, fg, bg)}
          {this.app === 'themes' && renderThemes(this, fg, bg)}
          {this.app === 'pro' && renderPro(this, fg, bg)}
          {this.app === 'j2me' && renderJ2meInfo(this, fg, bg)}
          {this.app === 'device' && renderDeviceInfo(this, fg, bg)}
          {this.app === 'store' && renderStoreApp(this, fg, bg)}
          {this.app === 'programs' && renderProgramsFolder(this, fg, bg)}

          {/* Global Nokia 3310 SMS Notification Overlay Banner */}
          {this.smsBannerTimer > 0 && (
            <View
              style={{
                position: 'absolute',
                top: 4,
                left: 6,
                right: 6,
                backgroundColor: fg,
                borderWidth: 1,
                borderColor: bg,
                paddingVertical: 3,
                paddingHorizontal: 6,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 999,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 2,
                elevation: 5,
              }}
            >
              <Text
                style={{
                  color: bg,
                  fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
                  fontSize: 8.5,
                  fontWeight: '900',
                  textAlign: 'center',
                }}
                numberOfLines={1}
              >
                {this.smsBanner}
              </Text>
            </View>
          )}
        </View>

        {/* OS Footer Taskbar (hidden during pure wallpaper preview and full-screen custom desktops) */}
        {!isPureWallPreview && !isFullCustomDesktop && (
          (this.postFormatWinStyle || this.menuStyle === 'windows' || this.menuStyle === 'windows_7' || this.menuStyle === 'windows_8') ? (
            renderWinPostFormatTaskbar(this)
          ) : (
            <View style={[styles.osFooter, { borderTopColor: fg }]}>
              <Text style={[styles.footerTxt, { color: fg }]} numberOfLines={1}>
                {this.app === 'desktop'
                  ? tOs('footerDesktop', this.lang)
                  : this.app === 'radio'
                  ? tOs('footerRadio', this.lang)
                  : this.app === 'ai'
                  ? tOs('footerAi', this.lang)
                  : this.app === 'sms'
                  ? tOs('footerSms', this.lang)
                  : this.app === 'weather'
                  ? tOs('footerWeather', this.lang)
                  : this.app === 'notes'
                  ? tOs('footerNotes', this.lang)
                  : this.app === 'paint'
                  ? tOs('footerPaint', this.lang)
                  : this.app === 'contacts'
                  ? tOs('footerContacts', this.lang)
                  : this.app === 'wallpapers'
                  ? tOs('footerWallpapers', this.lang)
                  : this.app === 'format'
                  ? tOs('footerFormat', this.lang)
                  : this.app === 'store'
                  ? tOs('footerStore', this.lang)
                  : this.app === 'programs'
                  ? tOs('footerPrograms', this.lang)
                  : tOs('footerDefault', this.lang)}
              </Text>
            </View>
          )
        )}
      </View>
    );
  }
}
