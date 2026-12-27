import React, { memo, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ImageSourcePropType, ScrollViewInstance, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { FONT, mix } from './colors';

/**
 * The parts every app screen on the LCD is built from.
 * `ink` is a lit segment and `paper` the glass; there are no other colours and no thin boxes.
 */
export interface Lcd {
  ink: string;
  paper: string;
}

/** Ink at a share of its strength, as a solid colour. */
export const faint = ({ ink, paper }: Lcd, share: number) => mix(ink, paper, share);

interface TxtProps {
  size?: number;
  color: string;
  lines?: number;
  /** Shrinks the text instead of cutting it. */
  fit?: boolean;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}
export function Txt({ size = 17, color, lines = 1, fit, style, children }: TxtProps) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={lines || undefined}
      adjustsFontSizeToFit={fit}
      style={[{ fontFamily: FONT.lcd, fontSize: size, lineHeight: Math.round(size * 1.25), letterSpacing: size > 26 ? -size * 0.035 : 0, color }, style]}
    >
      {children}
    </Text>
  );
}

/** A slide switch: the knob sits on the side that is on. */
export const Switch = memo(function Switch({ on, ink, paper }: Lcd & { on: boolean }) {
  return (
    <View style={[styles.switch, { borderColor: ink, backgroundColor: on ? ink : paper, alignItems: on ? 'flex-end' : 'flex-start' }]}>
      <View style={[styles.knob, { backgroundColor: on ? paper : ink }]} />
    </View>
  );
});

/** A level: lit blocks out of `steps`. */
export const Level = memo(function Level({ value, steps = 10, height = 16, ink, paper, style }: Lcd & { value: number; steps?: number; height?: number; style?: StyleProp<ViewStyle> }) {
  const lit = Math.round(Math.max(0, Math.min(1, value)) * steps);
  return (
    <View style={[{ flexDirection: 'row', gap: steps > 20 ? 2 : 3, height }, style]}>
      {Array.from({ length: steps }, (_, i) => (
        <View key={i} style={{ flex: 1, borderRadius: 2, backgroundColor: i < lit ? ink : faint({ ink, paper }, 0.18) }} />
      ))}
    </View>
  );
});

export interface LcdRow {
  id: string;
  label: string;
  value?: string;
  /** Draws a slide switch in place of the value. */
  on?: boolean;
  /** Draws a level in place of the value, 0..1. */
  level?: number;
  icon?: ImageSourcePropType;
  /** `icon` is a picture with its own colours. */
  photo?: boolean;
  /** Colour samples in front of the label. */
  dots?: string[];
}

const ROW = 42;
const ROW_MIN = 36;

const Row = memo(function Row({ row, selected, index, height, press, ink, paper }: Lcd & { row: LcdRow; selected: boolean; height: number; index: number; press: React.RefObject<(i: number) => void> }) {
  const lit = selected ? paper : ink;
  const back = selected ? ink : paper;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={row.value ? `${row.label}, ${row.value}` : row.label}
      onPress={() => press.current(index)}
      style={[styles.row, { height }, selected && { backgroundColor: ink }]}
    >
      {row.icon ? <Image source={row.icon} fadeDuration={0} style={[styles.rowIcon, row.photo ? { borderRadius: 5 } : { tintColor: lit }]} /> : null}
      {row.dots ? (
        <View style={styles.dots}>
          {row.dots.map((c, i) => <View key={i} style={[styles.dot, { backgroundColor: c, borderColor: lit }]} />)}
        </View>
      ) : null}
      <Txt size={19} color={lit} style={{ flex: 1 }}>{row.label}</Txt>
      {row.on !== undefined ? <Switch on={row.on} ink={lit} paper={back} />
        : row.level !== undefined ? <Level value={row.level} ink={lit} paper={back} style={{ width: 118 }} />
        : row.value ? <Txt size={15} color={lit} style={{ maxWidth: 148, textAlign: 'right' }}>{row.value}</Txt>
        : null}
    </Pressable>
  );
}, (a, b) => a.selected === b.selected && a.height === b.height && a.index === b.index && a.ink === b.ink && a.paper === b.paper
  && a.row.id === b.row.id && a.row.label === b.row.label && a.row.value === b.row.value && a.row.on === b.row.on
  && a.row.level === b.row.level && a.row.icon === b.row.icon && a.row.dots?.join() === b.row.dots?.join());

/** Shows as many rows as fit. The first tap selects, the second opens, as the A key does. */
export function List({ rows, index, onSelect, onOpen, ink, paper }: Lcd & { rows: LcdRow[]; index: number; onSelect?: (i: number) => void; onOpen?: () => void }) {
  const [height, setHeight] = useState(0);
  const press = useRef<(i: number) => void>(() => {});
  press.current = (i) => (i === index ? onOpen?.() : onSelect?.(i));
  // A long list fills its room to the last pixel: the rows give or take a little instead of leaving a gap below.
  const near = Math.max(1, Math.round(height / ROW));
  const page = near > 1 && height / near < ROW_MIN ? near - 1 : near;
  const rowHeight = rows.length > page ? height / page : Math.min(ROW, height / page);
  // Scrolls only as far as needed, so a tapped row stays under the finger for the second tap.
  const top = useRef(0);
  const start = Math.max(0, Math.min(Math.max(Math.min(top.current, index), index - page + 1), rows.length - page));
  if (height) top.current = start;
  const more = rows.length > page;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        {height ? rows.slice(start, start + page).map((row, i) => (
          <Row key={row.id} row={row} index={start + i} height={rowHeight} selected={start + i === index} press={press} ink={ink} paper={paper} />
        )) : null}
      </View>
      {more ? (
        <View style={[styles.rail, { backgroundColor: faint({ ink, paper }, 0.18) }]}>
          <View style={{ position: 'absolute', width: 4, borderRadius: 2, backgroundColor: ink, top: `${(start / rows.length) * 100}%`, height: `${(page / rows.length) * 100}%` }} />
        </View>
      ) : null}
    </View>
  );
}

/** A selector with a few positions. */
export function Tabs<T extends string>({ items, active, onSelect, ink, paper }: Lcd & { items: { id: T; label: string }[]; active: T; onSelect: (id: T) => void }) {
  return (
    <View style={[styles.tabs, { backgroundColor: faint({ ink, paper }, 0.14) }]}>
      {items.map((t) => {
        const on = t.id === active;
        return (
          <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onSelect(t.id)} style={[styles.tab, { flexGrow: t.label.length + 5 }, on && { backgroundColor: ink }]}>
            <Txt size={15} fit color={on ? paper : ink}>{t.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface PadKey {
  id: string;
  label: string;
  /** Stays lit without being selected, such as the running sum's sign. */
  lit?: boolean;
}
/** Keys drawn on the glass: calculator, phone, melody. */
export function Pad({ rows, selected, onPress, ink, paper, maxKey = 52 }: Lcd & { rows: PadKey[][]; selected?: string; onPress: (id: string, r: number, c: number) => void; maxKey?: number }) {
  return (
    <View style={{ flex: 1, gap: 5, justifyContent: 'flex-end' }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flex: 1, maxHeight: maxKey, flexDirection: 'row', gap: 5 }}>
          {row.map((k, c) => {
            const on = k.id === selected;
            return (
              <Pressable
                key={k.id}
                accessibilityRole="button"
                accessibilityLabel={k.label}
                onPress={() => onPress(k.id, r, c)}
                style={[styles.padKey, { backgroundColor: on ? ink : faint({ ink, paper }, k.lit ? 0.4 : 0.14) }]}
              >
                <Txt size={k.label.length > 2 ? 15 : 22} fit color={on ? paper : ink}>{k.label}</Txt>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** One solid button on the glass. */
export function Btn({ label, onPress, ink, paper, quiet, style }: Lcd & { label: string; onPress: () => void; quiet?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={[styles.btn, { backgroundColor: quiet ? faint({ ink, paper }, 0.14) : ink }, style]}>
      <Txt size={15} color={quiet ? ink : paper}>{label}</Txt>
    </Pressable>
  );
}

export function Empty({ icon, title, text, ink }: { icon: ImageSourcePropType; title: string; text?: string; ink: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <Image source={icon} fadeDuration={0} style={{ width: 84, height: 84, tintColor: ink }} />
      <Txt size={26} fit color={ink}>{title}</Txt>
      {text ? <Txt size={16} lines={2} color={ink} style={{ textAlign: 'center' }}>{text}</Txt> : null}
    </View>
  );
}

/** Text longer than the glass. The keys move `progress` (0..1), a finger moves it freely. */
export function Scroll({ progress, children, follow }: { progress: number; children: React.ReactNode; follow?: string | number }) {
  const ref = useRef<ScrollViewInstance>(null);
  const size = useRef({ view: 0, content: 0 });
  const go = () => ref.current?.scrollTo({ y: progress * Math.max(0, size.current.content - size.current.view), animated: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(go, [progress, follow]);
  return (
    <ScrollView
      ref={ref}
      style={{ flex: 1 }}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      onLayout={(e) => { size.current.view = e.nativeEvent.layout.height; }}
      onContentSizeChange={(_, h) => { size.current.content = h; go(); }}
    >
      {children}
    </ScrollView>
  );
}

/** A tuner scale: ticks with a needle at `at` (0..1). */
export const Scale = memo(function Scale({ at, ink, paper }: Lcd & { at: number }) {
  return (
    <View style={{ height: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 30, marginTop: 10 }}>
        {Array.from({ length: 41 }, (_, i) => (
          <View key={i} style={{ width: 2, height: i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10, borderRadius: 1, backgroundColor: i % 5 ? faint({ ink, paper }, 0.45) : ink }} />
        ))}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 5, top: 0, bottom: 0 }}>
        <View style={{ position: 'absolute', left: `${Math.max(0, Math.min(1, at)) * 100}%`, top: 0, bottom: 0, width: 5, borderRadius: 2.5, backgroundColor: ink }} />
      </View>
    </View>
  );
});

const hand = (size: number, length: number, width: number, deg: number, color: string) => (
  <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, alignItems: 'center', transform: [{ rotate: `${deg}deg` }] }}>
    <View style={{ width, height: length + size * 0.06, marginTop: size / 2 - length, borderRadius: width / 2, backgroundColor: color }} />
  </View>
);

/** A clock face of sixty ticks. With `share` the ticks run out instead of hands turning. */
export function Dial({ size, hours, minutes, seconds, share, ink, paper, children }: Lcd & { size: number; hours?: number; minutes?: number; seconds?: number; share?: number; children?: React.ReactNode }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Ticks size={size} lit={share === undefined ? -1 : Math.ceil(share * 60)} ink={ink} paper={paper} />
      {hours !== undefined && minutes !== undefined ? hand(size, size * 0.24, 9, (hours % 12) * 30 + minutes * 0.5, ink) : null}
      {minutes !== undefined ? hand(size, size * 0.36, 6, minutes * 6, ink) : null}
      {seconds !== undefined ? hand(size, size * 0.4, 2, seconds * 6, ink) : null}
      {children}
    </View>
  );
}
const Ticks = memo(function Ticks({ size, lit, ink, paper }: Lcd & { size: number; lit: number }) {
  return (
    <>
      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        const strong = lit < 0 ? major : i < lit;
        return (
          <View key={i} style={{ position: 'absolute', width: size, height: size, alignItems: 'center', transform: [{ rotate: `${i * 6}deg` }] }}>
            <View style={{ width: lit < 0 && !major ? 2 : 4, height: lit < 0 && !major ? 6 : 13, borderRadius: 2, backgroundColor: strong ? ink : faint({ ink, paper }, lit < 0 ? 0.45 : 0.18) }} />
          </View>
        );
      })}
    </>
  );
});

const ARROWS: Record<string, keyof typeof Ionicons.glyphMap> = { '<': 'caret-back', '>': 'caret-forward', '^': 'caret-up', v: 'caret-down' };

/** The line at the bottom that says what the keys below the glass do. */
export function KeyLine({ keys, ink, paper }: Lcd & { keys: [key: string, label: string][] }) {
  return (
    <View style={styles.keyLine}>
      {keys.map(([k, label]) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <View style={[styles.cap, { backgroundColor: ink }]}>
            {[...k].map((c) => (ARROWS[c] ? <Ionicons key={c} name={ARROWS[c]} size={12} color={paper} /> : <Txt key={c} size={13} color={paper}>{c}</Txt>))}
          </View>
          <Txt size={14} color={ink} style={{ flexShrink: 1 }}>{label}</Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  switch: { width: 46, height: 24, borderRadius: 12, borderWidth: 2.5, padding: 2.5 },
  knob: { width: 14, height: 14, borderRadius: 7 },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 7 },
  rowIcon: { width: 28, height: 28 },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 15, height: 15, borderRadius: 7.5, borderWidth: 1.5 },
  rail: { width: 4, borderRadius: 2, marginLeft: 6, marginVertical: 4 },
  tabs: { height: 34, flexDirection: 'row', borderRadius: 8, padding: 3, marginBottom: 8 },
  tab: { flexBasis: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 6, paddingHorizontal: 4 },
  padKey: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8, paddingHorizontal: 3 },
  btn: { height: 32, borderRadius: 8, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  keyLine: { height: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, gap: 10 },
  cap: { flexDirection: 'row', minWidth: 20, height: 20, borderRadius: 5, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
});
