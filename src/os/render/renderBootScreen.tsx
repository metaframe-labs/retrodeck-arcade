import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tOs } from '../../i18n/retroI18n';
import type { RetroDeckOS } from '../RetroDeckOS';

export function renderBootScreen(
  os: RetroDeckOS,
  fg: string,
  bg: string
): React.ReactNode {
  const t = os.bootTimer;
  const progress = Math.min(1, t / 3.1);
  // Smooth ease-out curve for a refined boot feel
  const eased = 1 - Math.pow(1 - progress, 2.2);
  const pct = Math.min(100, Math.round(eased * 100));
  const isPro = os.cb.getIsPro?.() ?? false;

  const statusText =
    pct < 38
      ? tOs('bootMemCheck', os.lang)
      : pct < 78
      ? tOs('bootMounting', { count: os.cb.getCartridges().length }, os.lang)
      : tOs('bootStarting', os.lang);

  return (
    <View style={[bootStyles.root, { backgroundColor: bg }]}>
      {/* Top breathing spacer */}
      <View style={bootStyles.spacerTop} />

      {/* Center Brand Lockup */}
      <View style={bootStyles.center}>
        <View style={bootStyles.wordmarkRow}>
          <Text style={[bootStyles.brand, { color: fg }]}>RETRODECK</Text>
          <View style={[bootStyles.osTag, { backgroundColor: fg }]}>
            <Text style={[bootStyles.osTagText, { color: bg }]}>OS</Text>
          </View>
        </View>

        <View style={[bootStyles.rule, { backgroundColor: fg }]} />

        <Text style={[bootStyles.edition, { color: fg }]}>
          {isPro ? 'PRO EDITION  ·  v1.2' : 'SYSTEM  ·  v1.2'}
        </Text>

        {/* Sleek minimal progress bar */}
        <View style={[bootStyles.track, { backgroundColor: bg, borderColor: fg }]}>
          <View
            style={[
              bootStyles.fill,
              { width: `${pct}%`, backgroundColor: fg },
            ]}
          />
        </View>
      </View>

      {/* Quiet bottom status */}
      <View style={bootStyles.footer}>
        <Text
          style={[bootStyles.status, { color: fg }]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {statusText}
        </Text>
      </View>
    </View>
  );
}

const bootStyles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  spacerTop: {
    height: 16,
  },
  center: {
    alignItems: 'center',
    width: '100%',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    fontSize: 20,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: 3,
  },
  osTag: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 2,
  },
  osTagText: {
    fontSize: 10,
    fontWeight: '900',
    fontFamily: 'monospace',
    letterSpacing: 1.2,
  },
  rule: {
    width: 36,
    height: 1.5,
    marginTop: 10,
    marginBottom: 8,
    opacity: 0.35,
  },
  edition: {
    fontSize: 8,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 2,
    opacity: 0.65,
    marginBottom: 22,
  },
  track: {
    width: 148,
    height: 4,
    borderRadius: 2,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  footer: {
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  status: {
    fontSize: 8,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 0.8,
    opacity: 0.55,
  },
});
