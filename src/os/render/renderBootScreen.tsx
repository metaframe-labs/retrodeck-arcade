import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONT } from '../../hardware/colors';
import type { RetroDeckOS } from '../RetroDeckOS';

/** The name fills up while the console starts: the wait itself is the picture. */
export function renderBootScreen(os: RetroDeckOS, fg: string, bg: string): React.ReactNode {
  const progress = Math.min(1, os.bootTimer / 3.1);
  const eased = 1 - Math.pow(1 - progress, 2.2);
  const cells = Math.round(eased * 16);
  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <Text allowFontScaling={false} style={[styles.name, { color: fg }]}>RetroDeck</Text>
      <View style={styles.row}>
        {Array.from({ length: 16 }, (_, i) => (
          <View key={i} style={[styles.cell, { backgroundColor: fg, opacity: i < cells ? 1 : 0.14 }]} />
        ))}
      </View>
      <Text allowFontScaling={false} style={[styles.maker, { color: fg }]}>MetaFrame Labs</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 12 },
  name: { fontFamily: FONT.lcd, fontSize: 46, lineHeight: 54, letterSpacing: -2 },
  row: { flexDirection: 'row', gap: 4 },
  cell: { width: 9, height: 9, borderRadius: 5 },
  maker: { fontFamily: FONT.lcd, fontSize: 16, lineHeight: 20, letterSpacing: -0.3 },
});
