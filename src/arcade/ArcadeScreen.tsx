import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArcadeGameInstance, ArcadeStats } from './types';
import { ARENA_H, boardZoom, FIELD_MIN_H, FIELD_W, SCORE_LINE } from './field';
import { titleCase } from '../hardware/carts';
import { FONT } from '../hardware/colors';
import { RetroPalette } from '../theme/palettes';
import { pickLang, useTranslation } from '../i18n/retroI18n';
import { J2meScreen } from '../j2me/J2meScreen';


interface ArcadeScreenProps {
  game: ArcadeGameInstance;
  stats: ArcadeStats;
  palette: RetroPalette;
  scanlines: boolean;
  isPaused: boolean;
  cartridgeTitle: string;
  cartridgeId: string;
  isOsMode?: boolean;
  /** Height of the LCD as a share of its width. */
  aspect?: number;
  controlsHint?: string;
  onRestartGame?: () => void;
  onReturnToOS?: () => void;
  gameOverMenuSelection?: number; // 0: RESTART, 1: OS DESKTOP
  cartridgeReady?: boolean;
  onStartCartridge?: () => void;
  j2meJarPath?: string;
}

const styles = StyleSheet.create({
  /** The black frame lies a little deeper than the shell. */
  hole: { padding: 10 },
  frameLayer: { position: 'absolute', left: -2, right: -2, top: -2, bottom: -3 },
  frame: {
    position: 'absolute', left: 2, right: 2, top: 2, bottom: 3,
    backgroundColor: '#161616',
    borderRadius: 25,
    boxShadow:
      'inset 0 5px 4px rgba(0,0,0,0.75), inset 0 -1.5px 1px rgba(255,255,255,0.10), inset 2px 0 3px rgba(0,0,0,0.5), inset -2px 0 3px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.22), 0 0 0 1px rgba(0,0,0,0.35)',
  },
  glass: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    boxShadow: 'inset 0 4px 6px rgba(0,0,0,0.28), inset 0 0 2px rgba(0,0,0,0.35)',
  },
  screen: {
    width: '100%',
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  scanline: {
    position: 'absolute',
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
  panel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderBottomWidth: 1.5 },
  panelScore: { fontFamily: FONT.lcd, fontSize: 28, lineHeight: 34, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  panelSide: { flexDirection: 'row', gap: 12 },
  panelText: { fontFamily: FONT.lcd, fontSize: 15, lineHeight: 20, letterSpacing: -0.3 },
  room: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  sheet: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18, zIndex: 10 },
  big: { fontFamily: FONT.lcd, fontSize: 32, lineHeight: 38, letterSpacing: -1, textAlign: 'center' },
  medium: { fontFamily: FONT.lcd, fontSize: 22, lineHeight: 26, letterSpacing: -0.5, textAlign: 'center' },
  score: { fontFamily: FONT.lcd, fontSize: 64, lineHeight: 70, letterSpacing: -2.5, textAlign: 'center' },
  small: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 18, textAlign: 'center' },
  bar: { fontFamily: FONT.lcd, fontSize: 16, lineHeight: 20, letterSpacing: -0.3, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, overflow: 'hidden' },
  choices: { flexDirection: 'row', gap: 12, marginTop: 4 },
  bottomHintBar: {
    position: 'absolute',
    bottom: 4,
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  bottomHintText: { fontFamily: FONT.lcd, fontSize: 11.5, lineHeight: 15, paddingHorizontal: 9, borderRadius: 8, overflow: 'hidden' },
});

// Blurred shadows are expensive. Kept as textures they are drawn once, not again for each game frame.
const frame = (
  <View pointerEvents="none" collapsable={false} renderToHardwareTextureAndroid style={styles.frameLayer}>
    <View style={styles.frame} />
  </View>
);
const glass = <View pointerEvents="none" collapsable={false} renderToHardwareTextureAndroid style={styles.glass} />;

export const ArcadeScreen: React.FC<ArcadeScreenProps> = ({
  game,
  stats,
  palette,
  scanlines,
  isPaused,
  cartridgeTitle,
  cartridgeId,
  isOsMode = false,
  aspect = 0.75,
  controlsHint,
  onRestartGame,
  onReturnToOS,
  gameOverMenuSelection = 0,
  cartridgeReady = false,
  onStartCartridge,
  j2meJarPath,
}) => {
  const { lang } = useTranslation();
  const [size, setSize] = useState({ w: 320, h: 240 });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width } = e.nativeEvent.layout;
    if (width > 0) {
      // 4:3 Aspect Ratio (Retro Arcade Standard)
      setSize({ w: width, h: Math.round(width * 0.75) });
    }
  };

  const screenHeight = Math.round(size.w * aspect);
  // The canvas is always 320 wide; games get one line of score and all the room under it.
  const gameScale = size.w / FIELD_W;
  const canvasHeight = Math.max(FIELD_MIN_H, screenHeight / gameScale);
  const panelHeight = Math.min(SCORE_LINE, canvasHeight - FIELD_MIN_H);
  const zoom = boardZoom(cartridgeId, canvasHeight - panelHeight);
  const scanlineSurfaceHeight = j2meJarPath ? screenHeight : canvasHeight;

  const scanlineCount = 48;
  const scanlineRows = useMemo(() => {
    if (!scanlines) return null;
    const lines: React.ReactNode[] = [];
    const step = scanlineSurfaceHeight / scanlineCount;
    for (let i = 0; i < scanlineCount; i++) {
      lines.push(
        <View
          key={i}
          style={[
            styles.scanline,
            {
              top: i * step,
              height: Math.max(1, step * 0.28),
              backgroundColor: palette.scanlineColor,
            },
          ]}
        />
      );
    }
    return lines;
  }, [scanlines, scanlineSurfaceHeight, palette.scanlineColor]);

  const raw = stats.message ?? '';
  const overMessage = /^GAME ?OVER!?$/i.test(raw) ? pickLang(lang, 'Game over', 'Oyun bitti') : raw[0] + raw.slice(1).toLowerCase();

  return (
    <View style={styles.hole}>
      {frame}
      {/* Retro Arcade / J2ME Viewport */}
      <View
        onLayout={handleLayout}
        style={[
          styles.screen,
          {
            aspectRatio: 1 / aspect,
            backgroundColor: palette.screenBg,
          },
        ]}
      >
        {/* Keep the J2ME surface inside the LCD viewport, above the regular arcade scene. */}
        {j2meJarPath ? (
          <>
            <J2meScreen jarPath={j2meJarPath} style={StyleSheet.absoluteFill} />
            {scanlineRows}
          </>
        ) : (
          <View
            style={{
              position: 'absolute',
              width: FIELD_W,
              height: canvasHeight,
              left: (size.w - FIELD_W) / 2,
              top: (screenHeight - canvasHeight) / 2,
              transform: [{ scale: gameScale }],
            }}
          >
            {isOsMode ? (
              game.renderEntities(palette)
            ) : (
              <>
                {panelHeight > 20 ? (
                  <View style={[styles.panel, { height: panelHeight, borderBottomColor: palette.pixelOn }]}>
                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.panelScore, { color: palette.pixelOn }]}>{stats.score}</Text>
                    <View style={styles.panelSide}>
                      <Text allowFontScaling={false} style={[styles.panelText, { color: palette.pixelOn }]}>{pickLang(lang, 'Best', 'Rekor')} {Math.max(stats.highScore, stats.score)}</Text>
                      <Text allowFontScaling={false} style={[styles.panelText, { color: palette.pixelOn }]}>{pickLang(lang, 'Level', 'Seviye')} {stats.level}</Text>
                      <Text allowFontScaling={false} style={[styles.panelText, { color: palette.pixelOn }]}>{pickLang(lang, 'Lives', 'Can')} {stats.lives}</Text>
                    </View>
                  </View>
                ) : null}
                <View style={styles.room}>
                  <View style={{ width: FIELD_W, height: ARENA_H, transform: [{ scale: zoom }] }}>{game.renderEntities(palette)}</View>
                </View>
              </>
            )}

            {/* Before the start: the name, how to play, one line that says what to press. */}
            {!isOsMode && !isPaused && !stats.gameOver && (stats.isMenu || cartridgeReady) && (
              <Pressable onPress={onStartCartridge} style={[styles.sheet, { backgroundColor: palette.screenBg }]}>
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.big, { color: palette.pixelOn }]}>{cartridgeTitle}</Text>
                {controlsHint ? (
                  <Text allowFontScaling={false} numberOfLines={4} style={[styles.small, { color: palette.pixelOn }]}>{controlsHint}</Text>
                ) : null}
                <Text allowFontScaling={false} style={[styles.bar, { color: palette.screenBg, backgroundColor: palette.pixelOn }]}>
                  {pickLang(lang, 'Press A to start', 'Başlamak için A')}
                </Text>
              </Pressable>
            )}

            {/* Scanlines Filter */}
            {scanlineRows}

            {isPaused && (
              <View style={[styles.sheet, { backgroundColor: `${palette.screenBg}E6` }]}>
                <Text allowFontScaling={false} style={[styles.big, { color: palette.pixelOn }]}>{pickLang(lang, 'Paused', 'Durdu')}</Text>
              </View>
            )}

            {(stats.gameOver || stats.message?.includes('VICTORY')) && stats.message && !isPaused && (
              <View style={[styles.sheet, { backgroundColor: `${palette.screenBg}F2` }]}>
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.medium, { color: palette.pixelOn }]}>{overMessage}</Text>
                <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[styles.score, { color: palette.pixelOn }]}>{stats.score}</Text>
                {stats.highScore > 0 ? (
                  <Text allowFontScaling={false} style={[styles.small, { color: palette.pixelOn }]}>
                    {stats.score >= stats.highScore ? pickLang(lang, 'New best', 'Yeni rekor') : pickLang(lang, `Best ${stats.highScore}`, `Rekor ${stats.highScore}`)}
                  </Text>
                ) : null}
                {!isOsMode && (
                  <View style={styles.choices}>
                    {[
                      { label: pickLang(lang, 'Again', 'Tekrar'), act: onRestartGame },
                      { label: pickLang(lang, 'Menu', 'Menü'), act: onReturnToOS },
                    ].map((c, i) => (
                      <Pressable key={i} onPress={c.act} hitSlop={8}>
                        <Text allowFontScaling={false} style={[styles.bar, i === gameOverMenuSelection ? { color: palette.screenBg, backgroundColor: palette.pixelOn } : { color: palette.pixelOn }]}>{c.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {glass}

        {/* Nothing may lie over a running game; how to play stands on its start screen. */}
        {!j2meJarPath && isOsMode && stats.subMessage && !stats.message && !stats.isMenu && !isPaused && (
          <View style={styles.bottomHintBar}>
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.bottomHintText, { color: palette.screenBg, backgroundColor: palette.pixelOn }]}>
              {titleCase(stats.subMessage)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};
