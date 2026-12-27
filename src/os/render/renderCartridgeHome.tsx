import React from 'react';
import { Image, Text, View } from 'react-native';
import { APP_ICONS, appIcon, appName, gameIcon, titleCase } from '../../hardware/carts';
import { LcdStrip, StripItem } from '../../hardware/LcdStrip';
import { FONT } from '../../hardware/colors';
import { isCartridgeProLocked } from '../../arcade/cartridges';
import { pickLang } from '../../i18n/retroI18n';
import type { RetroDeckOS } from '../RetroDeckOS';

/** The strip must get the same list and the same callbacks on every frame, so both are kept per console. */
interface Kept {
  key: string;
  items: StripItem[];
  select: (i: number) => void;
  open: () => void;
}
const homes = new WeakMap<RetroDeckOS, Kept>();
const games = new WeakMap<RetroDeckOS, Kept>();

function keep(store: WeakMap<RetroDeckOS, Kept>, os: RetroDeckOS, key: string, build: () => Omit<Kept, 'key'>): Kept {
  const old = store.get(os);
  if (old?.key === key) return old;
  const kept = { key, ...build() };
  store.set(os, kept);
  return kept;
}

export function renderCartridgeHome(os: RetroDeckOS, fg: string, renderWallBackdrop: () => React.ReactNode): React.ReactNode {
  const icons = os.getVisibleDesktopIcons();
  const item = icons[Math.min(os.deskIdx, icons.length - 1)] ?? icons[0];
  if (!item) return null;
  const kept = keep(homes, os, `${os.lang}:${icons.map((i) => i.id).join()}`, () => ({
    items: icons.map((i) => ({ id: i.id, name: appName(i.id, os.lang === 'tr'), icon: appIcon(i.id) })),
    select: (i) => {
      os.deskIdx = i;
      os.cb.onPlaySound?.('hit');
    },
    open: () => {
      const icon = os.getVisibleDesktopIcons()[os.deskIdx];
      if (icon) os.cb.onPlaySound?.(os.launchDesktopApp(icon.id));
    },
  }));
  const unread = item.id === 'sms' && os.unreadSmsCount > 0 ? pickLang(os.lang, `${os.unreadSmsCount} new`, `${os.unreadSmsCount} yeni`) : undefined;
  const mailWaiting = os.unreadSmsCount > 0 && item.id !== 'sms';
  return (
    <View style={{ flex: 1 }}>
      {renderWallBackdrop()}
      <LcdStrip key="home" items={kept.items} index={Math.min(os.deskIdx, icons.length - 1)} note={unread} color={fg} onSelect={kept.select} onOpen={kept.open} />
      {mailWaiting ? (
        <View style={{ position: 'absolute', right: 8, top: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Image source={APP_ICONS.sms} style={{ width: 24, height: 24, tintColor: fg }} fadeDuration={0} />
          <Text allowFontScaling={false} style={{ fontFamily: FONT.lcd, fontSize: 17, color: fg }}>{os.unreadSmsCount}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function renderCartridgeGames(os: RetroDeckOS, fg: string): React.ReactNode {
  const entries = os.getArcadeCatalogEntries();
  const entry = entries[Math.min(os.gameIdx, entries.length - 1)];
  if (!entry) return null;
  const kept = keep(games, os, entries.map((e) => (e.kind === 'jar' ? e.jar.appPath : e.cart.id)).join(), () => ({
    items: entries.map((e) =>
      e.kind === 'jar'
        ? { id: e.jar.appPath, name: e.jar.name, icon: APP_ICONS.j2me }
        : { id: e.cart.id, name: titleCase(e.cart.title), icon: gameIcon(e.cart.id) }
    ),
    select: (i) => {
      os.gameIdx = i;
      os.cb.onPlaySound?.('hit');
    },
    open: () => {
      const chosen = os.getArcadeCatalogEntries()[os.gameIdx];
      if (chosen) os.cb.onPlaySound?.(os.launchArcadeEntry(chosen));
    },
  }));
  const best = entry.kind === 'cart' ? os.cb.getHighScores()[entry.cart.id] ?? 0 : 0;
  const locked = entry.kind === 'cart' && isCartridgeProLocked(entry.cart.id, os.cb.getIsPro?.() ?? false);
  const note = entry.kind === 'jar' ? 'Java' : locked ? 'Pro' : best > 0 ? pickLang(os.lang, `Best ${best}`, `Rekor ${best}`) : undefined;
  return <LcdStrip key="games" items={kept.items} index={Math.min(os.gameIdx, entries.length - 1)} note={note} color={fg} onSelect={kept.select} onOpen={kept.open} />;
}
