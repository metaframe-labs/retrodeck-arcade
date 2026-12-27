import React, { memo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from '../i18n/retroI18n';
import { HardwareColors } from '../hardware/colors';
import { Key } from '../hardware/Key';

interface RetroNumericDeckProps {
  colors: HardwareColors;
  onPressKey: (key: string) => void;
  onControlChange?: (key: string, pressed: boolean) => void;
  onNav: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onSoftLeft?: () => void;
  onSoftRight?: () => void;
}

const LETTERS: Record<string, string> = { '1': '.,!', '2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz', '*': '+', '0': '␣', '#': '⇧' };
const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['*', '0', '#']];

/** Numbers on the left, directions and call keys on the right. */
export const RetroNumericDeck = memo(function RetroNumericDeck(props: RetroNumericDeckProps) {
  const { colors: c } = props;
  const { tUi } = useTranslation();
  const [low, setLow] = useState(false);
  // The console redraws every frame with new callbacks; the keys must not.
  const live = useRef(props);
  live.current = props;
  const tap = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };
  /** `control` is the name the Java runtime knows the key by. */
  const wire = (control: string | null, act: () => void) => ({
    onPressIn: () => {
      tap();
      if (control) live.current.onControlChange?.(control, true);
    },
    onPressOut: () => {
      if (control) live.current.onControlChange?.(control, false);
    },
    onPress: act,
  });
  const press = (k: string) => () => live.current.onPressKey(k);
  const plain = { color: c.key, ink: c.keyInk };
  const digit = (d: string) => (
    <Key key={d} style={styles.key} color={c.main} ink={c.mainInk} size={low ? 16 : 23} low={low} label={d} sub={LETTERS[d]} {...wire(d, press(d))} />
  );
  const nav = (dir: 'up' | 'down' | 'left' | 'right', label: string) => (
    <Key style={styles.key} {...plain} icon={`caret-${dir === 'left' ? 'back' : dir === 'right' ? 'forward' : dir}` as never} accessibilityLabel={label} {...wire(dir, () => live.current.onNav(dir))} />
  );
  const right = [
    <>
      <Key style={styles.key} {...plain} label="L" size={16} {...wire('softleft', () => live.current.onSoftLeft?.())} />
      {nav('up', 'Up')}
      <Key style={styles.key} {...plain} label="R" size={16} {...wire('softright', () => live.current.onSoftRight?.())} />
    </>,
    <>
      {nav('left', 'Left')}
      <Key style={styles.key} {...plain} label="OK" size={18} {...wire('OK', press('OK'))} />
      {nav('right', 'Right')}
    </>,
    <>
      <Key style={styles.key} {...plain} icon="call" iconColor="#4CC38A" accessibilityLabel="Call" {...wire('OK', press('CALL'))} />
      {nav('down', 'Down')}
      <Key style={styles.key} {...plain} icon="call" iconColor="#FF6B5E" iconTurn="135deg" accessibilityLabel="End" {...wire(null, press('END'))} />
    </>,
    <>
      <Key style={styles.key} {...plain} icon="backspace" accessibilityLabel={tUi('numDel')} {...wire('DEL', press('DEL'))} />
      <Key style={styles.key} {...plain} icon="arrow-undo" accessibilityLabel={tUi('numBack')} {...wire('BACK', press('BACK'))} />
    </>,
  ];
  return (
    <View collapsable={false} renderToHardwareTextureAndroid style={styles.wrap} onLayout={(e) => setLow(e.nativeEvent.layout.height < 250)}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          <View style={styles.half}>{row.map(digit)}</View>
          <View style={styles.half}>{right[i]}</View>
        </View>
      ))}
    </View>
  );
}, (a, b) => a.colors === b.colors);

const styles = StyleSheet.create({
  wrap: { flex: 1, margin: -10, padding: 10, gap: 7 },
  row: { flex: 1, flexDirection: 'row', gap: 14 },
  half: { flex: 1, flexDirection: 'row', gap: 6 },
  key: { flex: 1 },
});
