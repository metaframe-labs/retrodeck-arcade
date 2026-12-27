import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, Image, ImageSourcePropType, Platform, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { FONT, HardwareColors } from './colors';

export type ArcadeButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b';

const DPAD = {
  rest: [require('../../assets/hardware/dpad-rest-mask.png'), require('../../assets/hardware/dpad-rest-shade.png')],
  up: [require('../../assets/hardware/dpad-up-mask.png'), require('../../assets/hardware/dpad-up-shade.png')],
  down: [require('../../assets/hardware/dpad-down-mask.png'), require('../../assets/hardware/dpad-down-shade.png')],
  left: [require('../../assets/hardware/dpad-left-mask.png'), require('../../assets/hardware/dpad-left-shade.png')],
  right: [require('../../assets/hardware/dpad-right-mask.png'), require('../../assets/hardware/dpad-right-shade.png')],
} as const;
const ROUND = {
  rest: [require('../../assets/hardware/round-rest-mask.png'), require('../../assets/hardware/round-rest-shade.png')],
  down: [require('../../assets/hardware/round-down-mask.png'), require('../../assets/hardware/round-down-shade.png')],
} as const;

/** Drawn size of the pad in design units (a 412 wide phone). */
export const PAD_WIDTH = 412;
export const PAD_HEIGHT = 196;
const DPAD_AT = { x: 116, y: 92 };
const A_AT = { x: 346, y: 62 };
const B_AT = { x: 278, y: 122 };
const TURBO_AT = { x: 262, y: 26, w: 84, h: 38 };

/** All states stay mounted and only change opacity, so a press never waits for an image to decode. */
const Part = memo(function Part({ states, active, color, width, height, left, top }: {
  states: Record<string, readonly ImageSourcePropType[]>; active: string; color: string; width: number; height: number; left: number; top: number;
}) {
  return (
    <View style={{ position: 'absolute', left, top, width, height }}>
      {Object.entries(states).map(([name, [mask, shade]]) => (
        <View key={name} style={[StyleSheet.absoluteFill, { opacity: name === active ? 1 : 0 }]} collapsable={false}>
          <Image source={mask} style={[styles.image, { tintColor: color }]} fadeDuration={0} />
          <Image source={shade} style={styles.image} fadeDuration={0} />
        </View>
      ))}
    </View>
  );
});

interface ControlPadProps {
  colors: HardwareColors;
  scale: number;
  /** What A and B do in this game, printed beside the keys. */
  aName?: string;
  bName?: string;
  turboLabel?: string;
  onButtonChange: (btn: ArcadeButton, pressed: boolean) => void;
}

const NONE: Record<ArcadeButton | 'turbo', boolean> = { up: false, down: false, left: false, right: false, a: false, b: false, turbo: false };
const BUTTONS: ArcadeButton[] = ['up', 'down', 'left', 'right', 'a', 'b'];
/** Taps shorter than this would fall between two engine frames. */
const MIN_LATCH_MS = 34;

export const ControlPad = memo(function ControlPad({ colors, scale, aName, bName, turboLabel, onButtonChange }: ControlPadProps) {
  const [down, setDown] = useState(NONE);
  const downRef = useRef(NONE);
  const since = useRef<Partial<Record<ArcadeButton, number>>>({});
  const release = useRef<Partial<Record<ArcadeButton, ReturnType<typeof setTimeout>>>>({});
  const origin = useRef({ x: 0, y: 0 });
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const turboTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const change = useRef(onButtonChange);
  change.current = onButtonChange;
  const hasTurbo = Boolean(turboLabel);

  const stopTurbo = useCallback(() => {
    if (turboTimer.current) clearInterval(turboTimer.current);
    turboTimer.current = null;
  }, []);

  const apply = useCallback((next: typeof NONE) => {
    const prev = downRef.current;
    if ((Object.keys(next) as (keyof typeof NONE)[]).every((k) => prev[k] === next[k])) return;
    downRef.current = next;
    let hit = false;
    for (const b of BUTTONS) {
      if (next[b] === prev[b]) continue;
      if (next[b]) {
        hit = true;
        const waiting = release.current[b];
        if (waiting) clearTimeout(waiting);
        delete release.current[b];
        since.current[b] = Date.now();
        change.current(b, true);
      } else {
        const left = MIN_LATCH_MS - (Date.now() - (since.current[b] ?? 0));
        if (left > 0) {
          release.current[b] = setTimeout(() => {
            delete release.current[b];
            change.current(b, false);
          }, left);
        } else change.current(b, false);
      }
    }
    if (next.turbo && !prev.turbo) {
      hit = true;
      let on = true;
      change.current('a', true);
      turboTimer.current = setInterval(() => {
        on = !on;
        change.current('a', on);
      }, 85);
    } else if (!next.turbo && prev.turbo) {
      stopTurbo();
      change.current('a', next.a);
    }
    if (hit && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setDown(next);
  }, [stopTurbo]);

  // Raw touches instead of Pressables: the pad must read two thumbs at once, and a thumb may slide from B to A.
  const read = useCallback((e: GestureResponderEvent) => {
    const next = { ...NONE };
    for (const t of e.nativeEvent.touches) {
      const x = (t.pageX - origin.current.x) / scale;
      const y = (t.pageY - origin.current.y) / scale;
      if (x < 0 || x > PAD_WIDTH || y < -14 || y > PAD_HEIGHT + 14) continue;
      if (x < 212) {
        const dx = x - DPAD_AT.x;
        const dy = y - DPAD_AT.y;
        if (Math.hypot(dx, dy) < 12) continue;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (angle > -157.5 && angle < -22.5) next.up = true;
        if (angle > 22.5 && angle < 157.5) next.down = true;
        if (angle > -67.5 && angle < 67.5) next.right = true;
        if (angle < -112.5 || angle > 112.5) next.left = true;
      } else if (hasTurbo && Math.abs(x - TURBO_AT.x) < TURBO_AT.w / 2 && y < TURBO_AT.y + TURBO_AT.h / 2 + 6) {
        next.turbo = true;
      } else {
        const toA = Math.hypot(x - A_AT.x, y - A_AT.y);
        const toB = Math.hypot(x - B_AT.x, y - B_AT.y);
        if (Math.min(toA, toB) > 66) continue;
        next[toA < toB ? 'a' : 'b'] = true;
      }
    }
    apply(next);
  }, [apply, hasTurbo, scale]);

  const start = useCallback((e: GestureResponderEvent) => {
    e.persist();
    box.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
    read(e);
  }, [read]);

  const measure = useCallback(() => {
    box.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
  }, []);

  useEffect(() => () => {
    stopTurbo();
    Object.values(release.current).forEach((t) => t && clearTimeout(t));
    for (const b of BUTTONS) if (downRef.current[b] || downRef.current.turbo) change.current(b, false);
  }, [stopTurbo]);

  const s = scale;
  const tilt = down.up ? 'up' : down.down ? 'down' : down.left ? 'left' : down.right ? 'right' : 'rest';
  const arrow = (dir: 'up' | 'down' | 'left' | 'right', dx: number, dy: number, turn: string) => (
    <View
      style={[styles.arrow, {
        left: (DPAD_AT.x + dx - 7) * s, top: (DPAD_AT.y + dy - 10) * s,
        borderLeftWidth: 7 * s, borderRightWidth: 7 * s, borderBottomWidth: 12 * s,
        borderBottomColor: colors.keyInk, transform: [{ rotate: turn }], opacity: down[dir] ? 0.6 : 1,
      }]}
    />
  );
  const letter = (text: string, at: { x: number; y: number }, ink: string, isDown: boolean) => (
    <Text allowFontScaling={false} style={[styles.letter, { left: (at.x - 30) * s, top: (at.y - 21 + (isDown ? 3 : 0)) * s, width: 60 * s, fontSize: 28 * s, lineHeight: 34 * s, color: ink }]}>
      {text}
    </Text>
  );
  const name = (text: string | undefined, x: number, y: number) =>
    text ? (
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { left: (x - 60) * s, top: y * s, width: 120 * s, fontSize: 14 * s, color: colors.print }]}>
        {text}
      </Text>
    ) : null;

  return (
    <View
      ref={box}
      collapsable={false}
      onLayout={measure}
      onTouchStart={start}
      onTouchMove={read}
      onTouchEnd={read}
      onTouchCancel={read}
      style={{ width: PAD_WIDTH * s, height: PAD_HEIGHT * s }}
    >
      <View pointerEvents="none" collapsable={false} renderToHardwareTextureAndroid style={StyleSheet.absoluteFill}>
        <Part states={DPAD} active={tilt} color={colors.key} width={176 * s} height={176 * s} left={(DPAD_AT.x - 88) * s} top={(DPAD_AT.y - 86) * s} />
        {arrow('up', 0, -54, '0deg')}
        {arrow('down', 0, 54, '180deg')}
        {arrow('left', -54, 0, '-90deg')}
        {arrow('right', 54, 0, '90deg')}
        <Part states={ROUND} active={down.b ? 'down' : 'rest'} color={colors.key} width={96 * s} height={100 * s} left={(B_AT.x - 48) * s} top={(B_AT.y - 48) * s} />
        <Part states={ROUND} active={down.a ? 'down' : 'rest'} color={colors.main} width={96 * s} height={100 * s} left={(A_AT.x - 48) * s} top={(A_AT.y - 48) * s} />
        {letter('B', B_AT, colors.keyInk, down.b)}
        {letter('A', A_AT, colors.mainInk, down.a)}
        {name(bName, B_AT.x, B_AT.y + 48)}
        {name(aName, A_AT.x, A_AT.y + 48)}
        {turboLabel ? (
          <View style={[styles.turbo, {
            left: (TURBO_AT.x - TURBO_AT.w / 2) * s, top: (TURBO_AT.y - TURBO_AT.h / 2 + (down.turbo ? 2 : 0)) * s,
            width: TURBO_AT.w * s, height: TURBO_AT.h * s, borderRadius: (TURBO_AT.h / 2) * s, backgroundColor: colors.key,
            boxShadow: down.turbo ? TURBO_DOWN : TURBO_UP,
          }]}>
            <Text allowFontScaling={false} style={{ fontFamily: FONT.bold, fontSize: 15 * s, color: colors.keyInk, letterSpacing: -0.3 }}>{turboLabel}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});

const TURBO_UP = '0 0 0 2px rgba(0,0,0,0.85), 0 5px 5px rgba(0,0,0,0.4), inset 0 1.5px 1.5px rgba(255,255,255,0.24), inset 0 -4px 5px rgba(0,0,0,0.3)';
const TURBO_DOWN = '0 0 0 2px rgba(0,0,0,0.85), inset 0 4px 6px rgba(0,0,0,0.45)';

const styles = StyleSheet.create({
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  arrow: { position: 'absolute', width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  letter: { position: 'absolute', textAlign: 'center', fontFamily: FONT.bold },
  name: { position: 'absolute', textAlign: 'center', fontFamily: FONT.bold, letterSpacing: -0.2 },
  turbo: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
