import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, StyleSheet, Text, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { FONT } from './colors';

export interface StripItem {
  id: string;
  name: string;
  icon: ImageSourcePropType;
}

interface LcdStripProps {
  /** Must keep its identity while nothing changes: the console redraws 60 times a second. */
  items: StripItem[];
  index: number;
  note?: string;
  color: string;
  onSelect: (index: number) => void;
  onOpen: () => void;
}

const ICON = 156;
/** A full screen apart: at rest only one is in sight. */
const STEP = 320;
const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** One big picture and its name. Swipe for the next one, tap to open. */
export const LcdStrip = memo(function LcdStrip({ items, index, note, color, onSelect, onOpen }: LcdStripProps) {
  const n = Math.max(1, items.length);
  // The strip never ends, so the position counts on without wrapping.
  const [at, setAt] = useState(index);
  const live = useRef({ at, n, onSelect, onOpen });
  live.current = { at, n, onSelect, onOpen };
  const pos = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    let delta = wrap(index - live.current.at, n);
    if (delta > n / 2) delta -= n;
    const next = live.current.at + delta;
    live.current.at = next;
    if (delta) setAt(next);
    Animated.spring(pos, { toValue: next, useNativeDriver: true, speed: 22, bounciness: 3 }).start();
  }, [index, n, pos]);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => pos.setValue(live.current.at - g.dx / STEP),
    onPanResponderRelease: (e, g) => {
      const { at: from, n: count } = live.current;
      // Measured at the lift: under load a quick swipe can end without a single move event and would pass for a tap.
      const dx = e.nativeEvent.pageX - g.x0;
      const dy = e.nativeEvent.pageY - g.y0;
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        live.current.onOpen();
        return;
      }
      const moved = Math.round(-dx / STEP - g.vx * 0.6) || (Math.abs(dx) > 40 ? -Math.sign(dx) : 0);
      if (moved && count > 1) live.current.onSelect(wrap(from + moved, count));
      else Animated.spring(pos, { toValue: from, useNativeDriver: true, speed: 22, bounciness: 3 }).start();
    },
    onPanResponderTerminate: () => {
      Animated.spring(pos, { toValue: live.current.at, useNativeDriver: true }).start();
    },
  }), [pos]);

  const current = items[wrap(at, n)];
  return (
    <View
      style={styles.fill}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={current?.name}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate') onOpen();
        else onSelect(wrap(at + (e.nativeEvent.actionName === 'increment' ? 1 : -1), n));
      }}
      {...pan.panHandlers}
    >
      <View pointerEvents="none" style={styles.strip}>
        {(n > 1 ? [-2, -1, 0, 1, 2] : [0]).map((o) => {
          const i = at + o;
          const item = items[wrap(i, n)];
          if (!item) return null;
          const away = Animated.subtract(i, pos);
          return (
            <Animated.View
              key={i}
              style={[styles.icon, {
                transform: [{ translateX: Animated.multiply(away, STEP) }],
              }]}
            >
              <Image source={item.icon} style={{ width: ICON, height: ICON, tintColor: color }} fadeDuration={0} />
            </Animated.View>
          );
        })}
      </View>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.name, { color }]}>{current?.name}</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.note, { color }]}>{note ?? ' '}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  strip: { width: '100%', height: ICON, alignItems: 'center' },
  icon: { position: 'absolute', top: 0, width: ICON, height: ICON },
  name: { fontFamily: FONT.lcd, fontSize: 40, lineHeight: 50, letterSpacing: -1.5, marginTop: 14, paddingHorizontal: 14 },
  note: { fontFamily: FONT.lcd, fontSize: 17, lineHeight: 21 },
});
