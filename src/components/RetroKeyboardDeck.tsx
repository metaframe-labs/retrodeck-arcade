import React, { memo, useCallback, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from '../i18n/retroI18n';
import { FONT, HardwareColors } from '../hardware/colors';
import { Key } from '../hardware/Key';

interface RetroKeyboardDeckProps {
  colors: HardwareColors;
  value: string;
  placeholder?: string;
  targetLabel?: string;
  secure?: boolean;
  onChangeText: (next: string) => void;
  onSubmit: () => void;
}

const NUMS = [...'1234567890'];
const SYMS = ['-', '_', '.', '/', ':', '@', '?', '!', '+', '='];
const TOP = [...'qwertyuiop'];
const HOME = [...'asdfghjkl'];
const LOW = [...'zxcvbnm'];

const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

const Caps = memo(function Caps({ colors: c, shift, symbols, onKey, onShift, onSymbols, onBackspace, onSend, sendLabel, spaceLabel }: {
  colors: HardwareColors; shift: boolean; symbols: boolean; sendLabel: string; spaceLabel: string;
  onKey: (ch: string) => void; onShift: () => void; onSymbols: () => void; onBackspace: () => void; onSend: () => void;
}) {
  const cap = (ch: string, dark = false) => {
    const shown = shift ? ch.toUpperCase() : ch;
    return <Key key={ch} style={styles.key} radius={7} size={18} color={dark ? c.key : c.main} ink={dark ? c.keyInk : c.mainInk} label={shown} onPressIn={tap} onPress={() => onKey(shown)} />;
  };
  const dark = { color: c.key, ink: c.keyInk, radius: 7, onPressIn: tap };
  return (
    <View collapsable={false} renderToHardwareTextureAndroid style={styles.caps}>
      <View style={styles.row}>{(symbols ? SYMS : NUMS).map((k) => cap(k, true))}</View>
      <View style={styles.row}>{TOP.map((k) => cap(k))}</View>
      <View style={[styles.row, styles.home]}>{HOME.map((k) => cap(k))}</View>
      <View style={styles.row}>
        <Key style={styles.wide} {...dark} size={16} icon="arrow-up" accessibilityLabel="Shift" latched={shift} onPress={onShift} />
        {LOW.map((k) => cap(k))}
        <Key style={styles.wide} {...dark} size={16} icon="backspace" accessibilityLabel="Backspace" onPress={onBackspace} />
      </View>
      <View style={styles.row}>
        <Key style={styles.wide} {...dark} size={16} label="#+=" latched={symbols} onPress={onSymbols} />
        <Key style={styles.space} {...dark} size={15} label={spaceLabel} onPress={() => onKey(' ')} />
        <Key style={styles.send} {...dark} size={16} label={sendLabel} onPress={onSend} />
      </View>
    </View>
  );
});

export const RetroKeyboardDeck: React.FC<RetroKeyboardDeckProps> = (props) => {
  const { colors: c, value, placeholder, targetLabel, secure = false, onChangeText, onSubmit } = props;
  const { lang, tUi } = useTranslation();
  const [shift, setShift] = useState(false);
  const [symbols, setSymbols] = useState(false);
  const live = useRef(props);
  live.current = props;
  // Fast typing can press two keys before the parent has redrawn, so the text is kept here too.
  const text = useRef(value);
  text.current = value;
  const change = useCallback((next: string) => {
    text.current = next;
    live.current.onChangeText(next);
  }, []);
  const onKey = useCallback((ch: string) => change(text.current + ch), [change]);
  const onBackspace = useCallback(() => {
    if (text.current) change(text.current.slice(0, -1));
  }, [change]);
  const onSend = useCallback(() => live.current.onSubmit(), []);
  const onShift = useCallback(() => setShift((s) => !s), []);
  const onSymbols = useCallback(() => setSymbols((s) => !s), []);

  return (
    <View style={styles.wrap}>
      <View style={styles.field}>
        <Text style={styles.target} numberOfLines={1}>{targetLabel ?? tUi('kbdBuffer')}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          placeholder={placeholder ?? tUi('kbdPlaceholder')}
          placeholderTextColor="#8C8C8C"
          secureTextEntry={secure}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        {value.length > 0 ? (
          <Text accessibilityRole="button" onPress={() => change('')} style={styles.clear}>{lang === 'tr' ? 'Sil' : 'Clear'}</Text>
        ) : null}
      </View>
      <Caps
        colors={c}
        shift={shift}
        symbols={symbols}
        onKey={onKey}
        onShift={onShift}
        onSymbols={onSymbols}
        onBackspace={onBackspace}
        onSend={onSend}
        sendLabel={lang === 'tr' ? 'Gönder' : 'Send'}
        spaceLabel={lang === 'tr' ? 'Boşluk' : 'Space'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center', height: 40, borderRadius: 9, paddingHorizontal: 12, gap: 10, backgroundColor: '#141414',
    boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.16)',
  },
  target: { fontFamily: FONT.regular, fontSize: 13, color: '#A8A8A8', maxWidth: 110 },
  input: { flex: 1, paddingVertical: 0, fontFamily: FONT.bold, fontSize: 16, color: '#FFFFFF' },
  clear: { fontFamily: FONT.bold, fontSize: 14, color: '#FFFFFF', paddingVertical: 8 },
  caps: { flex: 1, gap: 6, margin: -10, padding: 10 },
  row: { flex: 1, flexDirection: 'row', gap: 4 },
  home: { paddingHorizontal: 17 },
  key: { flex: 1 },
  wide: { flex: 1.5 },
  space: { flex: 4 },
  send: { flex: 2.4 },
});
