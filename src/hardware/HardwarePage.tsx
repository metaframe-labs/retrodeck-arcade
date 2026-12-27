import React, { memo } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { RetroPalette } from '../theme/palettes';
import { FONT, getHardwareColors } from './colors';
import { Key } from './Key';
import { faint, Txt } from './lcd';
import type { Lcd } from './lcd';

export interface PageKey {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  main?: boolean;
}

interface HardwarePageProps {
  palette: RetroPalette;
  title: string;
  note?: string;
  keys: PageKey[];
  children: React.ReactNode;
}

/** A full page built like the console: its shell, one tall LCD and a row of real keys under the thumb. */
export function HardwarePage({ palette, title, note, keys, children }: HardwarePageProps) {
  const insets = useSafeAreaInsets();
  const colors = getHardwareColors(palette);
  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: palette.chassisBg, paddingTop: Math.max(insets.top, 14) + 8, paddingBottom: Math.max(insets.bottom, 12) + 8 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.body, { backgroundColor: colors.body }]}>
        <View style={styles.head}>
          <Text style={[styles.title, { color: colors.print }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header">
            {title}
          </Text>
          {note ? <Text style={[styles.note, { color: colors.print }]}>{note}</Text> : null}
        </View>
        <View style={styles.bezel}>
          <View style={[styles.lcd, { backgroundColor: palette.screenBg }]}>{children}</View>
        </View>
        <View style={styles.keys}>
          {keys.map((k) => (
            <Key
              key={k.label}
              label={k.label}
              icon={k.icon}
              color={k.main ? colors.main : colors.key}
              ink={k.main ? colors.mainInk : colors.keyInk}
              style={styles.key}
              onPress={k.onPress}
            />
          ))}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Tabs that may run past the edge of the screen. */
export function Chips<T extends string>({ items, active, onSelect, ink, paper }: Lcd & { items: { id: T; label: string }[]; active: T | null; onSelect: (id: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.chipScroll} contentContainerStyle={styles.chips}>
      {items.map((item) => {
        const on = item.id === active;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(item.id)}
            style={[styles.chip, { backgroundColor: on ? ink : faint({ ink, paper }, 0.14) }]}
          >
            <Txt size={16} color={on ? paper : ink}>{item.label}</Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Field({ ink, paper, icon, onClear, ...input }: Lcd & TextInputProps & { icon?: keyof typeof Ionicons.glyphMap; onClear?: () => void }) {
  return (
    <View style={[styles.field, { backgroundColor: faint({ ink, paper }, 0.14) }]}>
      {icon ? <Ionicons name={icon} size={20} color={ink} /> : null}
      <TextInput placeholderTextColor={faint({ ink, paper }, 0.72)} selectionColor={ink} {...input} style={[styles.input, { color: ink }]} />
      {onClear && input.value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="×" hitSlop={12} onPress={onClear}>
          <Ionicons name="close" size={22} color={ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const Star = memo(function Star({ on, ink, label, onPress }: { on: boolean; ink: string; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} hitSlop={6} onPress={onPress} style={styles.star}>
      <Ionicons name={on ? 'star' : 'star-outline'} size={22} color={ink} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 12 },
  body: { flex: 1, borderRadius: 34, padding: 14, gap: 14, boxShadow: 'inset 0 2px 2px rgba(255,255,255,0.28), inset 0 -5px 8px rgba(0,0,0,0.28)' },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingHorizontal: 8, paddingTop: 4 },
  title: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 28, letterSpacing: -0.8 },
  note: { fontFamily: FONT.bold, fontSize: 17, letterSpacing: -0.3 },
  bezel: { flex: 1, backgroundColor: '#141414', borderRadius: 22, padding: 7 },
  lcd: { flex: 1, borderRadius: 16, overflow: 'hidden', paddingTop: 12 },
  keys: { flexDirection: 'row', gap: 12, height: 58 },
  key: { flex: 1 },
  chipScroll: { flexGrow: 0, flexShrink: 0 },
  chips: { gap: 6, paddingHorizontal: 12 },
  chip: { height: 40, borderRadius: 9, paddingHorizontal: 14, justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 46, borderRadius: 10, paddingHorizontal: 13, marginHorizontal: 12 },
  input: { flex: 1, fontFamily: FONT.bold, fontSize: 17, paddingVertical: 0 },
  star: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
