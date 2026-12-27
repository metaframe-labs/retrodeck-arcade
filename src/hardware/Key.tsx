import React, { memo } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT, mix } from './colors';

interface KeyProps {
  color: string;
  ink: string;
  label?: string;
  /** Small second print, such as the letters on a number key. */
  sub?: string;
  /** On a low key the second print stands beside the first instead of under it. */
  low?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconTurn?: string;
  size?: number;
  radius?: number;
  /** Stays down, like a latching switch. */
  latched?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
}

/** A moulded key in its hole: dark gap, side wall, lit top edge, and it really goes down when pressed. */
export const Key = memo(function Key({
  color, ink, label, sub, low, icon, iconColor, iconTurn, size = 17, radius = 11, latched = false, accessibilityLabel, style, onPress, onPressIn, onPressOut,
}: KeyProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={latched ? { selected: true } : undefined}
      hitSlop={4}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={style}
    >
      {({ pressed }) => {
        const down = pressed || latched;
        return (
          <View style={[styles.hole, { borderRadius: radius + 2, boxShadow: down ? DOWN_HOLE : UP_HOLE }]}>
            <View style={[styles.wall, { borderRadius: radius, backgroundColor: mix('#000000', color, 0.55) }]} collapsable={false}>
              <View
                collapsable={false}
                style={[
                  styles.face,
                  sub && low ? styles.pair : null,
                  { borderRadius: radius, backgroundColor: color, top: down ? 4 : 0, bottom: down ? 0 : 5, boxShadow: down ? DOWN_FACE : UP_FACE },
                ]}
              >
                {icon ? (
                  <Ionicons name={icon} size={size + 3} color={iconColor ?? ink} style={iconTurn ? { transform: [{ rotate: iconTurn }] } : undefined} />
                ) : null}
                {label ? (
                  <Text style={[styles.label, { color: ink, fontSize: size }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                    {label}
                  </Text>
                ) : null}
                {sub ? <Text allowFontScaling={false} style={[styles.sub, { color: ink }, low ? { fontSize: 8.5 } : { marginTop: -3 }]}>{sub}</Text> : null}
              </View>
            </View>
          </View>
        );
      }}
    </Pressable>
  );
});

const UP_HOLE = '0 3px 5px rgba(0,0,0,0.32)';
const DOWN_HOLE = '0 1px 1px rgba(0,0,0,0.18)';
const UP_FACE = 'inset 0 1.5px 1.5px rgba(255,255,255,0.24), inset 0 -4px 5px rgba(0,0,0,0.22), inset 2px 0 3px rgba(255,255,255,0.06), inset -2px 0 3px rgba(0,0,0,0.12)';
const DOWN_FACE = 'inset 0 4px 6px rgba(0,0,0,0.38), inset 0 -1px 1px rgba(255,255,255,0.10)';

const styles = StyleSheet.create({
  hole: { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', padding: 2 },
  wall: { flex: 1, overflow: 'hidden' },
  face: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  label: { fontFamily: FONT.bold, letterSpacing: -0.4 },
  sub: { fontFamily: FONT.regular, fontSize: 11, opacity: 0.75 },
  pair: { flexDirection: 'row', gap: 2 },
});
