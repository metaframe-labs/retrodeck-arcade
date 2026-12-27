import React from 'react';
import { Dimensions, Image, PixelRatio, Platform, Pressable, ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { APP_ICONS, appIcon, appName, gameIcon, titleCase } from '../../../hardware/carts';
import { Btn, Empty, faint, Level, List, Tabs, Txt } from '../../../hardware/lcd';
import type { LcdRow } from '../../../hardware/lcd';
import { pickLang } from '../../../i18n/retroI18n';
import { isPaletteProLocked, PALETTE_ORDER, RETRO_PALETTES } from '../../../theme/palettes';
import {
  DESKTOP_MENU_STYLES, hexWithAlpha, isMenuStyleProLocked, isStartupSoundProLocked, isWallpaperProLocked, MENU_STYLE_CATEGORIES, menuStyleCategoryIdx, REAL_POSTCARDS, STARTUP_SOUND_OPTIONS, STORE_CATALOG,
} from '../../retroOsData';
import type { DesktopMenuStyle } from '../../retroOsData';
import { getStoreFreeMbText, getStorePhaseLabel, getStoreVisibleItems } from '../../engine/storeSimEngine';
import type { RetroDeckOS } from '../../RetroDeckOS';
import { tidy, tidyName } from './lcdText';

const tabular = { fontVariant: ['tabular-nums' as const], letterSpacing: 0 };

// --- Store -------------------------------------------------------------------------------------

export function renderStore(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const items = getStoreVisibleItems(os);
  const index = Math.max(0, Math.min(os.storeIdx, items.length - 1));
  const item = items[index];
  const dl = os.storeDownload;
  const installedTab = os.storeTab === 'installed';
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        items={[
          { id: 'browse' as const, label: `${pickLang(L, 'All', 'Hepsi')} ${STORE_CATALOG.length}` },
          { id: 'installed' as const, label: `${pickLang(L, 'Installed', 'Yüklü')} ${os.installedStoreApps.length}` },
        ]}
        active={os.storeTab}
        onSelect={(id) => {
          os.storeTab = id;
          os.storeIdx = 0;
          os.storeRemoveConfirm = false;
          os.cb.onPlaySound?.('hit');
        }}
        {...lcd}
      />
      {items.length ? (
        <List
          rows={items.map((i) => ({
            id: i.id,
            label: appName(i.id, L === 'tr'),
            icon: appIcon(i.id),
            value: dl?.appId === i.id ? `${Math.round(dl.progress)}%`
              : installedTab ? undefined
              : os.installedStoreApps.includes(i.id) ? pickLang(L, 'Open', 'Aç') : pickLang(L, 'Get', 'Yükle'),
          }))}
          index={index}
          onSelect={(i) => {
            os.storeIdx = i;
            os.storeRemoveConfirm = false;
            os.cb.onPlaySound?.('hit');
          }}
          onOpen={() => os.triggerPressA()}
          {...lcd}
        />
      ) : <Empty icon={APP_ICONS.store} ink={fg} title={pickLang(L, 'Nothing here', 'Burası boş')} text={pickLang(L, 'Get apps from the first tab', 'Uygulamalar ilk sekmede')} />}
      {dl ? (
        <View style={{ height: 58, justifyContent: 'flex-end', gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={16} color={fg}>{appName(dl.appId, L === 'tr')}: {getStorePhaseLabel(dl.phase, L)}</Txt>
            <Txt size={16} color={fg} style={tabular}>{Math.min(100, Math.round(dl.progress))}%</Txt>
          </View>
          <Level value={dl.progress / 100} steps={24} height={20} {...lcd} />
        </View>
      ) : item ? (
        <View style={{ height: 58, justifyContent: 'flex-end' }}>
          <Txt size={15} lines={2} color={fg}>{pickLang(L, item.descEn, item.descTr)}</Txt>
          <Txt size={14} color={fg}>{item.sizeKb} KB, {getStoreFreeMbText(os)}</Txt>
        </View>
      ) : null}
    </View>
  );
}

// --- Settings ----------------------------------------------------------------------------------

const MENU_STYLES: Record<DesktopMenuStyle, [en: string, tr: string]> = {
  cartridge: ['One at a time', 'Tek tek'], grid: ['Grid', 'Izgara'], nokia: ['Classic phone', 'Klasik telefon'], list: ['List', 'Liste'], cards: ['Cards', 'Kartlar'],
  compact: ['Two columns', 'İki sütun'], dock: ['Dock', 'Dock'], wheel: ['Wheel', 'Çark'], grid5x2: ['Wide grid', 'Geniş ızgara'], split: ['Two panels', 'İki panel'],
  windows: ['Windows', 'Windows'], windows_7: ['Windows 7', 'Windows 7'], windows_8: ['Windows 8', 'Windows 8'], macos: ['macOS', 'macOS'], android: ['Android', 'Android'],
  psp_xmb: ['PSP', 'PSP'], xbox_blades: ['Xbox 360', 'Xbox 360'], cyberpunk: ['Linux tiles', 'Linux'], wii_channels: ['Wii', 'Wii'], pipboy: ['Pip-Boy', 'Pip-Boy'],
  ipod_classic: ['iPod', 'iPod'], nexus_os: ['Nexus', 'Nexus'],
};

export function renderSetup(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const t = (en: string, tr: string) => pickLang(L, en, tr);
  const isPro = os.cb.getIsPro?.() ?? false;
  const inUse = t('In use', 'Seçili');
  const open = () => os.triggerPressA();

  if (os.setupSubPage === 'menu_style') {
    const cur = DESKTOP_MENU_STYLES[os.menuStylePickerIdx] ?? DESKTOP_MENU_STYLES[0];
    const group = MENU_STYLE_CATEGORIES[menuStyleCategoryIdx(cur)];
    const names: Record<string, string> = { basic: t('Basic', 'Temel'), windows: 'Windows', console: t('Console', 'Konsol'), os: t('System', 'Sistem') };
    return (
      <View style={{ flex: 1 }}>
        <Tabs
          items={MENU_STYLE_CATEGORIES.map((c) => ({ id: c.id, label: names[c.id] ?? tidy(pickLang(L, c.en, c.tr)) }))}
          active={group.id}
          onSelect={(id) => {
            const next = MENU_STYLE_CATEGORIES.find((c) => c.id === id);
            if (next) os.menuStylePickerIdx = DESKTOP_MENU_STYLES.indexOf(next.styles[0]);
            os.cb.onPlaySound?.('hit');
          }}
          {...lcd}
        />
        <List
          rows={group.styles.map((s) => ({ id: s, label: t(...MENU_STYLES[s]), value: s === os.menuStyle ? inUse : isMenuStyleProLocked(s, isPro) ? 'Pro' : undefined }))}
          index={group.styles.indexOf(cur)}
          onSelect={(i) => {
            os.menuStylePickerIdx = DESKTOP_MENU_STYLES.indexOf(group.styles[i]);
            os.cb.onPlaySound?.('hit');
          }}
          onOpen={open}
          {...lcd}
        />
      </View>
    );
  }

  const soundName = (id: string, name: string) => (id === 'auto' ? t('Automatic', 'Otomatik') : id === 'silent' ? t('Silent', 'Sessiz') : tidyName(name));
  if (os.setupSubPage === 'startup_sound') {
    return (
      <List
        rows={STARTUP_SOUND_OPTIONS.map((s) => ({ id: s.id, label: soundName(s.id, s.name), value: s.id === os.startupSoundId ? inUse : isStartupSoundProLocked(s.id, isPro) ? 'Pro' : undefined }))}
        index={os.startupSoundPickerIdx}
        onSelect={(i) => {
          os.startupSoundPickerIdx = i;
          os.cb.onPlaySound?.('hit');
        }}
        onOpen={open}
        {...lcd}
      />
    );
  }

  const wall = os.getActiveWallpaper();
  const sound = STARTUP_SOUND_OPTIONS.find((s) => s.id === os.startupSoundId) ?? STARTUP_SOUND_OPTIONS[0];
  const palette = RETRO_PALETTES[PALETTE_ORDER.find((id) => id === os.cb.getPaletteId?.()) ?? PALETTE_ORDER[0]];
  // The order is the one the A key acts on: see the setup part of retroOsInput.
  const rows: LcdRow[] = [
    { id: 'pro', label: 'RetroDeck Pro', value: isPro ? t('Active', 'Açık') : t('See', 'Bak') },
    { id: 'palette', label: t('Colour', 'Renk'), value: tidyName(palette.name) },
    { id: 'wall', label: t('Picture', 'Arka plan'), value: wall ? tidyName(wall.title) : t('None', 'Yok') },
    { id: 'menu', label: t('Menu style', 'Menü stili'), value: t(...MENU_STYLES[os.menuStyle]) },
    { id: 'sound', label: t('Start sound', 'Açılış sesi'), value: soundName(sound.id, sound.name) },
    { id: 'lines', label: t('Screen lines', 'Ekran çizgileri'), on: os.cb.getScanlines() },
    { id: 'clock', label: t('Clock', 'Saat'), value: os.clockFace === 'analog' ? t('Dial', 'Kadran') : t('Digits', 'Rakam') },
    { id: 'sms', label: t('Made-up messages', 'Sanal mesajlar'), on: os.liveAiSmsEnabled },
    { id: 'lang', label: t('Language', 'Dil'), value: t('English', 'Türkçe') },
    { id: 'vault', label: t('All games', 'Bütün oyunlar') },
    { id: 'studio', label: t('Game studio', 'Oyun stüdyosu') },
    { id: 'themes', label: t('Theme picker', 'Tema seçici') },
    { id: 'reboot', label: t('Restart', 'Yeniden başlat') },
    { id: 'format', label: t('Format game', 'Format oyunu') },
    { id: 'ota', label: t('Update', 'Güncelleme'), value: os.otaChecking ? t('Checking', 'Bakılıyor') : os.otaStatusMsg ? tidy(os.otaStatusMsg) : t('Check', 'Denetle') },
    { id: 'reset', label: t('Reset settings', 'Ayarları sıfırla'), value: os.setupResetConfirm && os.setupIdx === 15 ? t('Sure?', 'Emin misin?') : undefined },
  ];
  return (
    <List
      rows={rows}
      index={os.setupIdx}
      onSelect={(i) => {
        os.setupIdx = i;
        os.cb.onPlaySound?.('hit');
      }}
      onOpen={open}
      {...lcd}
    />
  );
}

// --- Themes ------------------------------------------------------------------------------------

export function renderThemes(os: RetroDeckOS, fg: string, bg: string) {
  const isPro = os.cb.getIsPro?.() ?? false;
  const active = os.cb.getPaletteId?.();
  const trial = os.cb.getThemeTrial?.();
  return (
    <List
      rows={PALETTE_ORDER.map((id) => {
        const p = RETRO_PALETTES[id];
        return { id, label: tidyName(p.name), dots: [p.deckBg, p.screenBg, p.bezelAccent], value: id === trial?.id ? `${Math.ceil(trial.left / 1000)} ${pickLang(os.lang, 's left', 'sn')}` : id === active ? pickLang(os.lang, 'In use', 'Seçili') : isPaletteProLocked(id, isPro) ? 'Pro' : undefined };
      })}
      index={os.themeIdx}
      onSelect={(i) => {
        os.themeIdx = i;
        os.cb.onPlaySound?.('hit');
      }}
      onOpen={() => os.triggerPressA()}
      ink={fg}
      paper={bg}
    />
  );
}

// --- Pictures ----------------------------------------------------------------------------------

export function renderWallpapers(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const t = (en: string, tr: string) => pickLang(L, en, tr);
  const total = REAL_POSTCARDS.length;
  const isPro = os.cb.getIsPro?.() ?? false;
  const entry = (i: number): { id: string; title: string; image: any } => {
    if (i === 0) return { id: 'none', title: t('No picture', 'Resim yok'), image: null };
    if (i === total + 1) return { id: 'custom', title: t('My photo', 'Fotoğrafım'), image: os.wallpaperCustomUri ? { uri: os.wallpaperCustomUri } : null };
    const card = REAL_POSTCARDS[i - 1];
    return { id: card.id, title: tidyName(card.title), image: card.image };
  };
  const cur = entry(os.wallpaperIdx);
  const activeId = os.wallpaperId || 'none';
  const mode = os.wallpaperViewMode;
  const viewBtn = (
    <Btn
      label={mode === 'grid3x2' ? t('Small', 'Küçük') : mode === 'grid4x3' ? t('Full', 'Tam') : t('Grid', 'Izgara')}
      onPress={() => {
        os.cycleWallpaperViewMode();
        os.cb.onPlaySound?.('hit');
      }}
      {...lcd}
    />
  );
  const state = cur.id === activeId ? t('In use', 'Seçili') : isWallpaperProLocked(cur.id, isPro) ? 'Pro' : `${os.wallpaperIdx}/${total}`;
  const heading = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1 }}>
        <Txt size={22} fit color={fg}>{cur.title}</Txt>
        <Txt size={15} color={fg}>{state}</Txt>
      </View>
      {viewBtn}
    </View>
  );

  if (mode === 'grid3x2' || mode === 'grid4x3') {
    const cols = mode === 'grid3x2' ? 3 : 4;
    const lines = mode === 'grid3x2' ? 2 : 3;
    const page = cols * lines;
    const start = Math.floor(os.wallpaperIdx / page) * page;
    return (
      <View style={{ flex: 1, gap: 8 }}>
        {heading}
        <View style={{ flex: 1, gap: 6 }}>
          {Array.from({ length: lines }, (_, r) => (
            <View key={r} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {Array.from({ length: cols }, (_x, c) => {
                const i = start + r * cols + c;
                if (i > total + 1) return <View key={c} style={{ flex: 1 }} />;
                const e = entry(i);
                const on = i === os.wallpaperIdx;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    accessibilityLabel={e.title}
                    onPress={() => {
                      os.wallpaperIdx = i;
                      if (e.id === 'custom' && !e.image) {
                        os.pickAndCropCustomWallpaper();
                        return;
                      }
                      os.setWallpaperById(e.id);
                      os.cb.onPlaySound?.('powerup');
                    }}
                    style={{ flex: 1, borderRadius: 8, overflow: 'hidden', borderWidth: on ? 4 : 0, borderColor: fg, alignItems: 'center', justifyContent: 'center', backgroundColor: faint(lcd, 0.14) }}
                  >
                    {e.image ? <Image source={e.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      : <Txt size={14} fit color={fg}>{e.id === 'custom' ? t('Photo', 'Foto') : t('None', 'Yok')}</Txt>}
                    {e.id === activeId ? <View style={{ position: 'absolute', right: 5, top: 5, width: 14, height: 14, borderRadius: 7, backgroundColor: fg, borderWidth: 2, borderColor: bg }} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    );
  }

  const clean = os.wallpaperCleanPreview;
  const bleed = { position: 'absolute' as const, left: -12, right: -12, top: -6, bottom: -6 };
  const tint = [t('Vivid', 'Canlı'), t('Balanced', 'Dengeli'), t('Soft', 'Yumuşak')][os.wallpaperDimIdx] ?? '';
  return (
    <Pressable
      style={{ flex: 1, justifyContent: 'flex-end' }}
      onPress={() => {
        if (cur.id === 'custom' && !cur.image) {
          os.pickAndCropCustomWallpaper();
          return;
        }
        os.wallpaperCleanPreview = !os.wallpaperCleanPreview;
        os.cb.onPlaySound?.('hit');
      }}
    >
      {cur.image ? <Image source={cur.image} style={[bleed, { width: undefined, height: undefined }]} resizeMode="cover" /> : null}
      {cur.image && !clean ? <View pointerEvents="none" style={[bleed, { backgroundColor: bg, opacity: os.getWallpaperDimOpacity() }]} /> : null}
      {clean && cur.image ? null : (
        <>
          {cur.image ? null : (
            <Empty icon={APP_ICONS.wallpapers} ink={fg} title={cur.title} text={cur.id === 'custom' ? t('Pick one from the gallery', 'Galeriden seç') : t('Plain screen', 'Düz ekran')} />
          )}
          <View style={{ borderRadius: 10, padding: 10, gap: 8, backgroundColor: hexWithAlpha(bg, 0.92) }}>
            {heading}
            {cur.image ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt size={15} color={fg}>{t('Tint', 'Ton')}: {tint}</Txt>
                {cur.id === 'custom' ? (
                  <Btn
                    quiet
                    label={os.wallpaperCustomDeleteConfirm ? t('Sure?', 'Emin misin?') : t('Delete', 'Sil')}
                    onPress={() => {
                      if (os.wallpaperCustomDeleteConfirm) os.removeCustomWallpaper();
                      else os.wallpaperCustomDeleteConfirm = true;
                      os.cb.onPlaySound?.('hit');
                    }}
                    {...lcd}
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  );
}

// --- Pro ---------------------------------------------------------------------------------------

const PLANS: Record<string, [en: string, tr: string]> = { weekly: ['Weekly', 'Haftalık'], monthly: ['Monthly', 'Aylık'], yearly: ['Yearly', 'Yıllık'], lifetime: ['Lifetime', 'Ömür boyu'] };

const PERIODS: Record<string, [en: string, tr: string]> = { WK: ['week', 'hafta'], MO: ['month', 'ay'], YR: ['year', 'yıl'] };

/** One choice on the purchase screen: solid when the keys stand on it. */
function ProChoice({ on, big, label, sub, value, onPress, ink, paper }: { on: boolean; big?: boolean; label: string; sub?: string; value?: string; onPress: () => void; ink: string; paper: string }) {
  const color = on ? paper : ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={[label, sub, value].filter(Boolean).join(', ')}
      onPress={onPress}
      style={{
        height: big ? 52 : 32, borderRadius: 9, paddingHorizontal: big ? 13 : 10, flexDirection: 'row', alignItems: 'center', justifyContent: big ? 'space-between' : 'center', gap: 10,
        flexGrow: big ? 0 : 1, backgroundColor: on ? ink : big ? faint({ ink, paper }, 0.16) : paper,
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <Txt size={big ? 20 : 15} color={color}>{label}</Txt>
        {sub ? <Txt size={14} color={color}>{sub}</Txt> : null}
      </View>
      {value ? <Txt size={24} fit color={color} style={{ flexShrink: 1, letterSpacing: -0.5 }}>{value}</Txt> : null}
    </Pressable>
  );
}

export function renderPro(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const t = (en: string, tr: string) => pickLang(L, en, tr);
  const lcd = { ink: fg, paper: bg };
  const isPro = os.cb.getIsPro?.() ?? false;
  const until = os.cb.getProExpirationDate?.();
  const plans = os.cb.getProPackages?.() ?? [{ type: 'lifetime' as const, title: 'LIFETIME', priceString: '...' }];
  const status = os.proStatusMsg ? tidy(os.proStatusMsg) : '';
  // The first tap moves there, the second presses A, as in every list.
  const go = (i: number) => () => {
    if (os.proIdx === i) return os.triggerPressA();
    os.proIdx = i;
    os.cb.onPlaySound?.('hit');
  };
  const bottom = (
    <View style={{ gap: 4 }}>
      {isPro ? null : plans.map((p, i) => (
        <ProChoice
          key={p.type}
          big
          on={os.proIdx === i}
          label={PLANS[p.type] ? t(...PLANS[p.type]) : tidy(p.title)}
          sub={p.type === 'lifetime' ? t('One payment', 'Tek ödeme') : p.badge === 'FREE TRIAL' ? t('Free trial, then renews', 'Önce ücretsiz, sonra yenilenir') : t('Renews by itself', 'Kendiliğinden yenilenir')}
          value={p.priceString === '...' ? t('See price', 'Fiyatı gör') : p.priceString.replace(/\s*\/\s*(WK|MO|YR)\b/i, (_, u: string) => ` / ${PERIODS[u.toUpperCase()][L === 'tr' ? 1 : 0]}`)}
          onPress={go(i)}
          {...lcd}
        />
      ))}
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <ProChoice on={os.proIdx === plans.length} label={t('Restore purchases', 'Satın alımı geri yükle')} onPress={go(plans.length)} {...lcd} />
        {__DEV__ ? <ProChoice on={os.proIdx === plans.length + 1} label={t('Reset', 'Sıfırla')} onPress={go(plans.length + 1)} {...lcd} /> : null}
      </View>
    </View>
  );

  if (isPro) {
    return (
      <View style={{ flex: 1 }}>
        <Txt size={64} fit color={fg}>Pro</Txt>
        <Txt size={24} lines={2} color={fg}>{until ? `${t('Active until', 'Bitiş')} ${new Date(until).toLocaleDateString()}` : t('Yours for good', 'Ömür boyu senin')}</Txt>
        {status ? <Txt size={17} lines={2} color={fg} style={{ marginTop: 8 }}>{status}</Txt> : null}
        <View style={{ flex: 1 }} />
        {bottom}
      </View>
    );
  }

  if (os.proGame) {
    const games = os.getLockedGames();
    const chosen = games.find((c) => c.id === os.proGame) ?? games[0];
    const rows = Array.from({ length: Math.ceil(games.length / 5) }, (_, r) => games.slice(r * 5, r * 5 + 5));
    return (
      <View style={{ flex: 1 }}>
        <Txt size={32} fit color={fg}>{titleCase(chosen.title)}</Txt>
        <Txt size={16} fit color={fg}>{status || t(`and ${games.length - 1} more games, 50+ themes, Java`, `ve ${games.length - 1} oyun daha, 50+ tema, Java`)}</Txt>
        <View style={{ flex: 1, marginVertical: 6 }}>
          {rows.map((row, r) => (
            <View key={r} style={{ flex: 1, flexDirection: 'row' }}>
              {row.map((c) => {
                const on = c.id === chosen.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={titleCase(c.title)}
                    onPress={() => {
                      if (os.proBusy) return;
                      os.proGame = c.id;
                      os.cb.onPlaySound?.('hit');
                    }}
                    style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: on ? fg : bg }}
                  >
                    <Image source={gameIcon(c.id)} fadeDuration={0} resizeMode="contain" style={{ width: 32, height: '84%', tintColor: on ? bg : fg }} />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        {bottom}
      </View>
    );
  }

  const worn = os.proTheme ?? os.proShown;
  const name = worn ? tidyName(RETRO_PALETTES[worn].name) : '';
  const rest = t(`With ${os.getLockedGames().length} more games, Java games and the game studio`, `${os.getLockedGames().length} oyun, Java oyunları ve oyun stüdyosu da içinde`);
  return (
    <View style={{ flex: 1 }}>
      {os.proTheme ? (
        <>
          <Txt size={46} fit lines={2} color={fg}>{name}</Txt>
          <Txt size={22} lines={2} color={fg}>{t('and 50+ more themes, yours for good', 've 50+ tema daha, ömür boyu senin')}</Txt>
        </>
      ) : (
        <>
          <Txt size={88} color={fg} style={{ lineHeight: 92 }}>50+</Txt>
          <Txt size={24} color={fg}>{t('themes. Now on:', 'tema. Şu an:')}</Txt>
          <Txt size={24} fit color={fg}>{name}</Txt>
        </>
      )}
      <View style={{ flex: 1 }} />
      <Txt size={16} lines={2} color={fg} style={{ marginBottom: 8 }}>{status || rest}</Txt>
      {bottom}
    </View>
  );
}

// --- Java --------------------------------------------------------------------------------------

export function renderJ2me(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const t = (en: string, tr: string) => pickLang(os.lang, en, tr);
  const games = os.j2meGames;
  if (!games.length) {
    return (
      <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => os.cb.onLaunchJ2me?.()}>
        <Empty icon={APP_ICONS.j2me} ink={fg} title={t('Java games', 'Java oyunları')} text={t('Pick a .jar file. The game and its saves stay here.', 'Bir .jar dosyası seç. Oyun ve kayıtları burada kalır.')} />
      </Pressable>
    );
  }
  const index = Math.max(0, Math.min(os.j2meIdx, games.length));
  const game = games[index];
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <List
        rows={[
          ...games.map((g) => ({ id: g.appPath, label: g.name, value: g.hasSave ? t('Saved', 'Kayıtlı') : undefined, icon: g.iconUri ? { uri: g.iconUri } : APP_ICONS.j2me, photo: Boolean(g.iconUri) })),
          { id: '+', label: t('Add a .jar', '.jar ekle') },
        ]}
        index={index}
        onSelect={(i) => {
          os.j2meIdx = i;
          os.j2meDeleteConfirm = false;
          os.cb.onPlaySound?.('hit');
        }}
        onOpen={() => os.triggerPressA()}
        {...lcd}
      />
      {game ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Txt size={15} color={fg} style={{ flex: 1 }}>{[game.vendor, game.version].filter(Boolean).join(', ')}</Txt>
          <Btn
            quiet={!os.j2meDeleteConfirm}
            label={os.j2meDeleteConfirm ? t('Sure?', 'Emin misin?') : t('Delete', 'Sil')}
            onPress={() => {
              if (!os.j2meDeleteConfirm) {
                os.j2meDeleteConfirm = true;
                os.cb.onPlaySound?.('hit');
              } else {
                os.removeSelectedJ2meGame();
                os.cb.onPlaySound?.('die');
              }
            }}
            {...lcd}
          />
        </View>
      ) : null}
    </View>
  );
}

// --- Device ------------------------------------------------------------------------------------

export function renderDeviceInfo(os: RetroDeckOS, fg: string, bg: string) {
  const t = (en: string, tr: string) => pickLang(os.lang, en, tr);
  const screen = Dimensions.get('screen');
  const density = PixelRatio.get();
  const info = Platform.OS === 'android' ? Platform.constants : null;
  const rn = info?.reactNativeVersion;
  const facts: [string, string][] = [
    [t('Model', 'Model'), `${info?.Manufacturer?.trim() ?? ''} ${info?.Model?.trim() || t('Unknown', 'Bilinmiyor')}`.trim()],
    ['Android', `${info?.Release ?? Platform.Version}${info?.Version ? `, API ${info.Version}` : ''}`],
    [t('Screen', 'Ekran'), `${Math.round(screen.width * density)} × ${Math.round(screen.height * density)}`],
    ['RetroDeck OS', Constants.nativeAppVersion || Constants.expoConfig?.version || '1'],
    ['React Native', rn ? `${rn.major}.${rn.minor}.${rn.patch}` : ''],
    // Mirrors VERSION_NAME in android/j2me-core/build.gradle.
    ['J2ME Loader', '1.8.2'],
  ];
  return (
    <ScrollView
      ref={(r) => {
        os.deviceScrollRef = r;
      }}
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
      scrollEventThrottle={16}
      onScroll={(e) => {
        os.deviceScrollY = e.nativeEvent.contentOffset.y;
      }}
    >
      {facts.filter(([, v]) => v).map(([label, value]) => (
        <View key={label} style={{ marginBottom: 10 }}>
          <Txt size={15} color={fg}>{label}</Txt>
          <Txt size={24} fit color={fg}>{value}</Txt>
        </View>
      ))}
      <View style={{ borderRadius: 8, padding: 10, backgroundColor: faint({ ink: fg, paper: bg }, 0.12) }}>
        <Txt size={15} color={fg}>{t('Open source licences', 'Açık kaynak lisansları')}</Txt>
        <Txt size={15} lines={0} color={fg}>J2ME-Loader (nikita36078), JL-Mod (woesss), dexlib2</Txt>
        <Txt size={15} lines={0} color={fg}>
          {t('Apache License 2.0. Original copyright and modification notices retained.', 'Apache License 2.0. Telif ve değişiklik bildirimleri korunmuştur.')}
        </Txt>
      </View>
    </ScrollView>
  );
}
