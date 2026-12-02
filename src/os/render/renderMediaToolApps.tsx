import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RetroAudioEngine } from '../../audio/RetroAudioEngine';
import { somaRadioService, SOMA_CHANNELS } from '../../services/somaRadioService';
import { styles } from '../retroOsStyles';
import {
  CALC_KEYS,
  COMPOSER_KEYS,
  NOKIA_SONGS,
  PAINT_ARTWORKS,
  TERM_PRESETS,
  WEATHER_SPRITES,
  WeatherSpriteKey,
  decodeWmoWeather,
} from '../retroOsData';
import { renderAnalogDial } from './renderCoreApps';
import { execPaintBarAction } from '../engine/retroOsInput';
import { tOs } from '../../i18n/retroI18n';
import type { RetroDeckOS } from '../RetroDeckOS';

export function renderRadio(os: RetroDeckOS, fg: string, bg: string) {
  const channel = somaRadioService.getChannel();
  const isPlaying = somaRadioService.getIsPlaying();
  const isLoading = somaRadioService.getIsLoading();
  const song = somaRadioService.getCurrentSong();
  const volPercent = Math.round(somaRadioService.getVolume() * 100);
  const channelIdx = somaRadioService.getChannelIndex();
  const totalChannels = SOMA_CHANNELS.length;

  // Animated visualizer bars simulation
  const bars = [4, 7, 12, 16, 9, 14, 8, 15, 11, 6, 13, 10, 5, 8];

  return (
    <View style={styles.listWrap}>
      {/* Radio Header / Frequency & Status */}
      <View
        style={[
          styles.aiPromptBar,
          {
            borderColor: fg,
            backgroundColor: isPlaying ? fg : 'transparent',
            marginBottom: 4,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          },
        ]}
      >
        <Text
          style={[
            styles.aiPromptTxt,
            { color: isPlaying ? bg : fg, fontSize: 9.5, fontWeight: '900' },
          ]}
        >
          {isPlaying ? tOs('radioOnAir', os.lang) : isLoading ? tOs('radioTuning', os.lang) : tOs('radioStandby', os.lang)} [{channel.freq}]
        </Text>
        <Text
          style={[
            styles.aiPromptTxt,
            { color: isPlaying ? bg : fg, fontSize: 9.5, fontWeight: '800' },
          ]}
        >
          VOL {volPercent}%
        </Text>
      </View>

      {/* Big Station Display Card */}
      <View
        style={[
          styles.calcScreen,
          {
            borderColor: fg,
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 5,
            height: 60,
            marginBottom: 4,
          },
        ]}
      >
        <Text
          style={[
            styles.clockDate,
            { color: fg, fontSize: 9, marginBottom: 1, letterSpacing: 1 },
          ]}
        >
          SomaFM CH {channelIdx + 1}/{totalChannels} • {channel.genre}
        </Text>
        <Text
          style={[
            styles.calcNum,
            { color: fg, fontSize: 15.5, lineHeight: 19, fontWeight: '900', letterSpacing: 0.5 },
          ]}
          numberOfLines={1}
        >
          {channel.name}
        </Text>
        <Text
          style={[
            styles.miniHint,
            { color: fg, fontSize: 9, opacity: 0.85, marginTop: 1 },
          ]}
          numberOfLines={1}
        >
          {channel.description}
        </Text>
      </View>

      {/* Live Now Playing Info & Visualizer */}
      <View
        style={[
          styles.aiChatBox,
          {
            borderColor: fg,
            paddingVertical: 4,
            paddingHorizontal: 7,
            marginBottom: 4,
            justifyContent: 'space-between',
          },
        ]}
      >
        <View>
          <Text
            style={[
              styles.miniHint,
              { color: fg, fontSize: 8.8, fontWeight: '900' },
            ]}
          >
            {tOs('radioNowPlaying', os.lang)}
          </Text>
          <Text
            style={[
              styles.aiChatLine,
              { color: fg, fontSize: 11.5, lineHeight: 15 },
            ]}
            numberOfLines={1}
          >
            {song?.title || (isPlaying ? tOs('radioStreaming', os.lang) : tOs('radioPressPlay', os.lang))}
          </Text>
          {song?.artist ? (
            <Text
              style={[
                styles.miniHint,
                { color: fg, fontSize: 9.5, opacity: 0.9 },
              ]}
              numberOfLines={1}
            >
              {tOs('radioBy', os.lang)}: {song.artist}
            </Text>
          ) : null}
        </View>

        {/* Retro Spectrum Bars */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            height: 18,
            marginTop: 2,
            paddingHorizontal: 4,
          }}
        >
          {bars.map((maxH, i) => {
            const activeH = isPlaying
              ? Math.max(3, Math.min(18, Math.round(((Math.sin((os.uptime * 10) + i) + 1) / 2) * maxH + 3)))
              : 2;
            return (
              <View
                key={i}
                style={{
                  width: 7,
                  height: activeH,
                  backgroundColor: fg,
                  borderRadius: 1,
                }}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function renderCalc(os: RetroDeckOS, fg: string, bg: string) {
  if (os.isNumericDeckActive) {
    const opBtns: { label: string; key: string }[] = [
      { label: '+', key: '+' },
      { label: '-', key: '-' },
      { label: '×', key: '*' },
      { label: '÷', key: '/' },
      { label: '.', key: '.' },
      { label: '=', key: '=' },
    ];
    return (
      <View style={styles.calcWrap}>
        <View style={styles.compHeader}>
          <Text style={[styles.compTitle, { color: fg }]}>RETRODECK CALC</Text>
          <Text style={[styles.compBpm, { color: fg }]}>
            {os.calcOp ? `[OP: ${os.calcOp}]` : '[NUM PAD]'}
          </Text>
        </View>
        <View
          style={[
            styles.swBox,
            {
              borderColor: fg,
              flex: 1,
              width: '100%',
              justifyContent: 'center',
              alignItems: 'flex-end',
              paddingHorizontal: 14,
              marginBottom: 6,
            },
          ]}
        >
          {os.calcAcc !== null && os.calcOp ? (
            <Text style={[styles.miniHint, { color: fg, opacity: 0.75, marginBottom: 2 }]}>
              {os.calcAcc} {os.calcOp}
            </Text>
          ) : null}
          <Text
            style={[
              styles.clockBig,
              {
                color: fg,
                fontSize: os.calcDisplay.length > 9 ? 18 : 26,
                letterSpacing: 1,
              },
            ]}
            numberOfLines={1}
          >
            {os.calcDisplay}
          </Text>
        </View>
        {/* Single-row touchable operators (+, -, ×, ÷, ., =) */}
        <View style={{ flexDirection: 'row', gap: 4, height: 26, marginBottom: 2 }}>
          {opBtns.map((op) => {
            const active = os.calcOp === op.key;
            return (
              <Pressable
                key={op.key}
                onPress={() => {
                  os.pressCalcKey(op.key);
                  os.cb.onPlaySound?.('hit');
                }}
                style={{
                  flex: 1,
                  borderWidth: 1.5,
                  borderColor: fg,
                  backgroundColor: active ? fg : 'transparent',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text
                  style={[
                    styles.compKeyTxt,
                    { color: active ? bg : fg, fontSize: 10 },
                  ]}
                >
                  {op.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  const formatOp = (op: string | null) =>
    op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : op || '';

  return (
    <View style={[styles.calcWrap, { gap: 5 }]}>
      {/* Pro Two-Line Pocket Calculator LCD */}
      <View
        style={{
          borderWidth: 1.8,
          borderColor: fg,
          borderRadius: 4,
          paddingHorizontal: 10,
          paddingVertical: 5,
          justifyContent: 'space-between',
          minHeight: 48,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View
            style={{
              backgroundColor: os.calcOp ? fg : 'transparent',
              borderWidth: 1,
              borderColor: fg,
              paddingHorizontal: 4,
              paddingVertical: 0.5,
              borderRadius: 2,
            }}
          >
            <Text
              style={{
                fontFamily: 'monospace',
                fontSize: 7.5,
                fontWeight: '900',
                color: os.calcOp ? bg : fg,
                letterSpacing: 0.6,
              }}
            >
              {os.calcOp ? `OP ${formatOp(os.calcOp)}` : 'RD-CALC'}
            </Text>
          </View>
          <Text
            style={{
              fontFamily: 'monospace',
              fontSize: 8.5,
              fontWeight: '800',
              color: fg,
              opacity: 0.72,
              fontVariant: ['tabular-nums'],
            }}
            numberOfLines={1}
          >
            {os.calcAcc !== null && os.calcOp ? `${os.calcAcc} ${formatOp(os.calcOp)}` : 'DEC'}
          </Text>
        </View>

        <Text
          style={{
            fontFamily: 'monospace',
            color: fg,
            fontSize: os.calcDisplay.length > 10 ? 15 : 20,
            lineHeight: 24,
            fontWeight: '900',
            textAlign: 'right',
            letterSpacing: 1,
            fontVariant: ['tabular-nums'],
          }}
          numberOfLines={1}
        >
          {os.calcDisplay}
        </Text>
      </View>

      {/* Tactile Pro Keypad Grid */}
      <View style={{ flex: 1, gap: 4 }}>
        {CALC_KEYS.map((row, r) => (
          <View key={r} style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            {row.map((k, c) => {
              const sel = r === os.calcR && c === os.calcC;
              const isOp = k === '+' || k === '-' || k === '*' || k === '/' || k === '=';
              const isActiveOp = os.calcOp === k;
              const label =
                k === '*' ? '×' : k === '/' ? '÷' : k === '-' ? '−' : k;
              return (
                <Pressable
                  key={`${r}-${c}`}
                  onPress={() => {
                    os.calcR = r;
                    os.calcC = c;
                    os.pressCalcKey(k);
                    os.cb.onPlaySound?.('hit');
                  }}
                  style={{
                    flex: 1,
                    borderWidth: sel || isOp ? 1.6 : 1,
                    borderColor: fg,
                    borderRadius: 3,
                    backgroundColor: sel || isActiveOp ? fg : 'transparent',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'monospace',
                      fontSize: isOp ? 12 : 11,
                      fontWeight: '900',
                      color: sel || isActiveOp ? bg : fg,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

export function renderClock(os: RetroDeckOS, fg: string, bg: string) {
  const d = new Date();
  const hours = d.getHours();
  const mins = d.getMinutes();
  const secs = d.getSeconds();
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dateStr = `${days[d.getDay()]} ${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]}`;

  const L = os.lang;
  return (
    <View style={[styles.listWrap, { gap: 4 }]}>
      <View style={[styles.aiTabsRow, { marginBottom: 0 }]}>
        {[
          { id: 'clk' as const, label: tOs('clockTabClk', L) },
          { id: 'sw' as const, label: tOs('clockTabSw', L) },
          { id: 'cd' as const, label: tOs('clockTabCd', L) },
        ].map((t) => {
          const active = os.clockTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                os.clockTab = t.id;
                os.cb.onPlaySound?.('hit');
              }}
              style={[
                styles.aiTabPill,
                {
                  borderColor: fg,
                  borderRadius: 2,
                  paddingVertical: 3,
                  backgroundColor: active ? fg : 'transparent',
                },
              ]}
            >
              <Text style={[styles.aiTabTxt, { fontSize: 8.8, color: active ? bg : fg }]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {os.clockTab === 'clk' ? (
        <View style={[styles.centerBox, { justifyContent: 'space-between', paddingVertical: 4 }]}>
          <View style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' }}>
            {os.clockFace === 'analog' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                {renderAnalogDial(fg, 92)}

                {/* Digital & Date Side Readout */}
                <View style={{ alignItems: 'flex-start', justifyContent: 'center', gap: 2 }}>
                  <Text style={[styles.swLbl, { color: fg, fontSize: 8.5, opacity: 0.75 }]}>
                    {tOs('clockAnalogLbl', L)}
                  </Text>
                  <Text style={[styles.swTime, { color: fg, fontSize: 18, fontVariant: ['tabular-nums'] }]}>
                    {hh}:{mm}:{ss}
                  </Text>
                  <Text style={[styles.clockDate, { color: fg, fontSize: 9.5, marginTop: 2, marginBottom: 0 }]}>
                    {dateStr}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={[styles.swBox, { borderColor: fg, borderRadius: 4, width: '94%', paddingVertical: 12 }]}>
                <Text style={[styles.swLbl, { color: fg, fontSize: 9, opacity: 0.8 }]}>
                  {tOs('clockDigitalLbl', L)}
                </Text>
                <Text style={[styles.clockBig, { color: fg, fontSize: 28, lineHeight: 34, fontVariant: ['tabular-nums'], marginVertical: 2 }]}>
                  {hh}:{mm}:{ss}
                </Text>
                <Text style={[styles.clockDate, { color: fg, fontSize: 10, marginBottom: 0 }]}>
                  {dateStr}
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.miniHint, { color: fg, fontSize: 8.5, fontWeight: '900', marginTop: 0 }]}>
            {tOs('clockClkHint', { next: os.clockFace === 'analog' ? tOs('digital', L) : tOs('analog', L) }, L)}
          </Text>
        </View>
      ) : (
        <View style={[styles.centerBox, { justifyContent: 'space-between', paddingVertical: 4 }]}>
          <Text style={[styles.clockDate, { color: fg, fontSize: 9.5, marginBottom: 0, fontVariant: ['tabular-nums'] }]}>
            {tOs('clockTimeHdr', L)} {hh}:{mm}:{ss}
          </Text>
          {os.clockTab === 'sw' ? (
            <View style={[styles.swBox, { borderColor: fg, borderRadius: 4, width: '94%', paddingVertical: 10 }]}>
              <Text style={[styles.swLbl, { color: fg, fontSize: 9 }]}>
                {tOs('clockSwHdr', L)} {os.swRunning ? tOs('clockRun', L) : tOs('clockStop', L)}
              </Text>
              <Text style={[styles.swTime, { color: fg, fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] }]}>
                {os.swTime.toFixed(2)}s
              </Text>
              {os.swLap > 0 && (
                <Text style={[styles.swLap, { color: fg, fontSize: 9.5, fontVariant: ['tabular-nums'] }]}>
                  {tOs('clockLap', L)}: {os.swLap.toFixed(2)}s
                </Text>
              )}
            </View>
          ) : (
            <View
              style={[
                styles.swBox,
                {
                  borderColor: fg,
                  borderRadius: 4,
                  width: '94%',
                  paddingVertical: 10,
                  backgroundColor: os.cdAlarmActive ? fg : 'transparent',
                },
              ]}
            >
              <Text style={[styles.swLbl, { color: os.cdAlarmActive ? bg : fg, fontSize: 9 }]}>
                {os.cdAlarmActive
                  ? tOs('clockCdAlarm', L)
                  : tOs('clockCdLabel', { sec: os.cdPresetSec }, L)}
              </Text>
              <Text style={[styles.swTime, { color: os.cdAlarmActive ? bg : fg, fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] }]}>
                {os.cdRemaining.toFixed(1)}s
              </Text>
            </View>
          )}
          <Text style={[styles.miniHint, { color: fg, fontSize: 8.5, fontWeight: '900', marginTop: 0 }]}>
            {os.clockTab === 'sw'
              ? tOs('clockSwHint', L)
              : tOs('clockCdHint', L)}
          </Text>
        </View>
      )}
    </View>
  );
}

export function renderSynth(os: RetroDeckOS, fg: string, bg: string) {
  const isPro = os.cb.getIsPro?.() ?? false;

  if (os.synthMode === 'list') {
    const visibleCount = 5;
    const start = Math.max(0, Math.min(os.songs.length - visibleCount, os.synthListIdx - 2));
    const slice = os.songs.slice(start, start + visibleCount);
    const selCustom = os.isCustomTune(os.synthListIdx);

    return (
      <View style={[styles.listWrap, { gap: 4 }]}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: fg,
            paddingHorizontal: 7,
            paddingVertical: 3,
            borderRadius: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1, marginRight: 6 }}>
            <Ionicons name="musical-notes" size={11} color={bg} />
            <Text style={[styles.subHeader, { color: bg, marginBottom: 0, fontSize: 9.5 }]} numberOfLines={1}>
              {tOs('synthTunesTitle', { cur: os.synthListIdx + 1, total: os.songs.length }, os.lang)}
            </Text>
          </View>
          <Text style={[styles.listMeta, { color: bg, fontSize: 8.2 }]}>
            {os.synthClearConfirm
              ? tOs('synthConfirmHdr', os.lang)
              : selCustom
              ? tOs('synthClearTag', os.lang)
              : tOs('synthSelTag', os.lang)}
          </Text>
        </View>

        <View style={{ flex: 1, justifyContent: 'flex-start', gap: 3 }}>
          {slice.map((s, i) => {
            const realIdx = start + i;
            const sel = realIdx === os.synthListIdx;
            const custom = os.isCustomTune(realIdx);
            const locked = custom && !isPro;
            const noteCount = s.notes.trim().split(/\s+/).filter(Boolean).length;
            const isRing = realIdx === os.ringtoneIdx;
            return (
              <Pressable
                key={`${s.title}-${realIdx}`}
                onPress={() => {
                  if (os.synthListIdx !== realIdx) {
                    os.synthListIdx = realIdx;
                    os.synthClearConfirm = false;
                    os.cb.onPlaySound?.('hit');
                  } else {
                    os.triggerPressA();
                  }
                }}
                style={[
                  styles.listRow,
                  {
                    flex: 1,
                    borderWidth: sel ? 1.5 : 1,
                    borderRadius: 2,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    marginBottom: 0,
                    backgroundColor: sel ? fg : 'transparent',
                    borderColor: fg,
                  },
                ]}
              >
                <Text style={[styles.listTxt, { color: sel ? bg : fg, fontSize: 10, lineHeight: 13 }]} numberOfLines={1}>
                  {sel ? '▶ ' : '  '}
                  {String(realIdx + 1).padStart(2, '0')}. {s.title.trim()}
                  {isRing ? ` ${tOs('synthRingTag', os.lang)}` : ''}
                </Text>
                <Text style={[styles.listMeta, { color: sel ? bg : fg, fontSize: 8.5 }]}>
                  {locked ? '[PRO]' : custom ? `${noteCount}N` : `${s.bpm}BPM`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.miniHint, { color: fg, fontSize: 8.2, fontWeight: '900', textAlign: 'center', marginTop: 0 }]} numberOfLines={1}>
          {os.synthClearConfirm
            ? tOs('synthConfirmClear', os.lang)
            : tOs('synthListHint', os.lang)}
        </Text>
      </View>
    );
  }

  const curSong = os.songs[os.songIdx];
  const isCustom = os.isCustomTune();
  const isLocked = isCustom && !isPro;
  const tokens = curSong.notes.trim().split(/\s+/).filter(Boolean);

  let activeNoteIdx = -1;
  if (os.melodyPlaying) {
    for (let i = 0; i < os.melodyEvents.length; i++) {
      const ev = os.melodyEvents[i];
      if (
        os.melodyTimer >= ev.startSec &&
        os.melodyTimer < ev.startSec + ev.durationSec
      ) {
        activeNoteIdx = i;
        break;
      }
    }
  }

  return (
    <View style={[styles.listWrap, { gap: 4 }]}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: fg,
          paddingHorizontal: 7,
          paddingVertical: 3,
          borderRadius: 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1, marginRight: 6 }}>
          <Ionicons name="musical-notes" size={11} color={bg} />
          <Text style={[styles.compTitle, { color: bg, fontSize: 9.5, flex: 1 }]} numberOfLines={1}>
            {os.songIdx + 1}/{os.songs.length} {curSong.title.trim()}
            {os.songIdx === os.ringtoneIdx ? ` ${tOs('synthRingTag', os.lang)}` : ''}
          </Text>
        </View>
        <Text style={[styles.compBpm, { color: bg, fontSize: 8.5 }]}>
          {isLocked ? '[PRO]' : (os.melodyPlaying ? tOs('synthPlaying', os.lang) : (isCustom ? tOs('synthSaved', os.lang) : `${curSong.bpm}BPM`))}
        </Text>
      </View>

      <View style={[styles.compStaff, { borderColor: fg, borderRadius: 3 }]}>
        <View style={styles.compTokensWrap}>
          {isLocked ? (
            <Text style={[styles.compTokTxt, { color: fg }]}>
              {tOs('synthLockedMsg', os.lang)}
            </Text>
          ) : (
            (() => {
              const WIN = 18;
              const startTok =
                activeNoteIdx >= 0
                  ? Math.max(0, Math.min(tokens.length - WIN, activeNoteIdx - 8))
                  : Math.max(0, tokens.length - WIN);
              const visibleTokens = tokens.slice(startTok, startTok + WIN);
              return (
                <>
                  {startTok > 0 && (
                    <Text style={[styles.compTokTxt, { color: fg, opacity: 0.65 }]}>
                      +{startTok}
                    </Text>
                  )}
                  {visibleTokens.map((tok, idx) => {
                    const absIdx = startTok + idx;
                    const isPlaying = absIdx === activeNoteIdx;
                    return (
                      <View
                        key={absIdx}
                        style={[styles.compTokPill, isPlaying && { backgroundColor: fg }]}
                      >
                        <Text style={[styles.compTokTxt, { color: isPlaying ? bg : fg }]}>
                          {tok}
                        </Text>
                      </View>
                    );
                  })}
                  {tokens.length === 0 && (
                    <Text style={[styles.compTokTxt, { color: fg }]}>
                      {isCustom
                        ? tOs('synthEmptyCustom', os.lang)
                        : tOs('synthEmptyPreset', os.lang)}
                    </Text>
                  )}
                </>
              );
            })()
          )}
        </View>
      </View>

      <View style={styles.compKeypad}>
        {COMPOSER_KEYS.map((item, idx) => {
          const sel = idx === os.synthIdx;
          const label =
            item.token === 'PLAY' && os.melodyPlaying ? tOs('synthBtnStop', os.lang) : item.label;
          return (
            <Pressable
              key={idx}
              onPress={() => {
                os.synthIdx = idx;
                os.triggerPressA();
              }}
              style={[
                styles.compKey,
                { borderColor: fg, backgroundColor: sel ? fg : 'transparent' },
              ]}
            >
              <Text style={[styles.compKeyTxt, { color: sel ? bg : fg }]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function renderPaint(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const barBtns = [
    tOs('paintBtnPrev', L),
    tOs('paintBtnNext', L),
    tOs('paintBtnInv', L),
    tOs('paintBtnClr', L),
  ];
  const headerTag =
    os.paintTitle === 'BLANK CANVAS'
      ? tOs('paintBlank', L)
      : os.paintTitle === 'CUSTOM ART'
      ? tOs('paintCustom', L)
      : `${os.paintTitle} (${os.paintArtIdx + 1}/${PAINT_ARTWORKS.length})`;

  return (
    <View style={styles.centerBox}>
      <View
        style={{
          width: 212,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 2,
        }}
      >
        <Text style={[styles.miniHint, { color: fg, marginTop: 0 }]}>{headerTag}</Text>
        <Text style={[styles.miniHint, { color: fg, marginTop: 0 }]}>
          {os.paintOnBar ? tOs('paintToolbar', L) : `(${os.paintC},${os.paintR})`}
        </Text>
      </View>

      <View style={[styles.paintBoard, { borderColor: fg, backgroundColor: bg, overflow: 'hidden' }]}>
        {os.paintGrid.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {row.map((on, c) => {
              const isCur = !os.paintOnBar && r === os.paintR && c === os.paintC;
              return (
                <View
                  key={c}
                  style={{
                    width: 13,
                    height: 13,
                    backgroundColor: on ? fg : bg,
                    borderWidth: isCur ? 2 : on ? 0.5 : 0.3,
                    borderColor: isCur ? (on ? bg : fg) : fg,
                    transform: [{ scale: on && !isCur ? 1.04 : 1 }],
                  }}
                />
              );
            })}
          </View>
        ))}
      </View>

      <View
        style={{
          width: 212,
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 4,
          marginTop: 3,
        }}
      >
        {barBtns.map((label, idx) => {
          const sel = os.paintOnBar && os.paintBarIdx === idx;
          return (
            <Pressable
              key={label}
              onPress={() => {
                os.paintOnBar = true;
                os.paintBarIdx = idx;
                const s = execPaintBarAction(os, idx);
                os.cb.onPlaySound?.(s);
              }}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: fg,
                backgroundColor: sel ? fg : 'transparent',
                paddingVertical: 1.5,
                alignItems: 'center',
              }}
            >
              <Text style={[styles.miniHint, { color: sel ? bg : fg, marginTop: 0 }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function renderWeather(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const data = os.weatherData;
  const cond = data ? decodeWmoWeather(data.code) : { label: tOs('syncing', L), sprite: 'CLOUD' as WeatherSpriteKey };
  const spans = WEATHER_SPRITES[cond.sprite];
  const dayTags = [tOs('weatherDay1', L), tOs('weatherDay2', L), tOs('weatherDay3', L)];

  return (
    <View style={styles.listWrap}>
      <View style={[styles.compHeader, { marginBottom: 4 }]}>
        <Text style={[styles.subHeader, { color: fg, marginBottom: 0, fontSize: 10, flex: 1, marginRight: 6 }]} numberOfLines={1}>
          {os.multiTapKey !== null ||
          (data && os.weatherQuery.trim().toLowerCase() !== data.city.trim().toLowerCase())
            ? `> ${os.weatherQuery.toUpperCase()}_`
            : data
            ? `◀ ${data.city}${data.region ? `, ${data.region}` : ''}${
                data.country ? `, ${data.country}` : ''
              } ▶`
            : `◀ ${os.weatherQuery.toUpperCase()} ▶`}
        </Text>
        <Text style={[styles.listMeta, { color: fg, fontSize: 8.2 }]}>
          {os.weatherLoading ? tOs('fetching', L) : 'OPEN-METEO'}
        </Text>
      </View>

      {os.weatherError ? (
        <View style={[styles.swBox, { borderColor: fg, flex: 1, justifyContent: 'center', width: '100%' }]}>
          <Text style={[styles.subHeader, { color: fg }]}>{os.weatherError}</Text>
          <Text style={[styles.miniHint, { color: fg }]}>
            {tOs('weatherRetryHint', L)}
          </Text>
        </View>
      ) : !data ? (
        <View style={[styles.swBox, { borderColor: fg, flex: 1, justifyContent: 'center', width: '100%' }]}>
          <Text style={[styles.subHeader, { color: fg }]}>
            {os.weatherLoading ? tOs('weatherLoadingMsg', L) : tOs('weatherPressFetch', L)}
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'space-between' }}>
          {/* Hero Current Forecast Box with 60 FPS Pixel LCD Animations */}
          {(() => {
            const t = os.uptime;
            const isStorm = cond.sprite === 'STORM';
            const lightningFlash = isStorm && (t % 2.8) < 0.12;
            const boxFg = lightningFlash ? bg : fg;
            const boxBg = lightningFlash ? fg : 'transparent';

            const spriteDx =
              cond.sprite === 'CLOUD'
                ? Math.round(Math.sin(t * 1.4) * 3)
                : cond.sprite === 'RAIN' || cond.sprite === 'STORM'
                ? Math.round(Math.sin(t * 2.2) * 1.5)
                : 0;
            const spriteDy =
              cond.sprite === 'SUN'
                ? Math.round(Math.sin(t * 2.6) * 1.5)
                : cond.sprite === 'SNOW'
                ? Math.round(Math.sin(t * 1.8) * 1)
                : 0;

            return (
              <View
                style={[
                  styles.swBox,
                  {
                    borderColor: fg,
                    backgroundColor: boxBg,
                    width: '100%',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    marginBottom: 4,
                    overflow: 'hidden',
                  },
                ]}
              >
                <View style={{ width: 48, height: 36, position: 'relative', overflow: 'hidden' }}>
                  {spans.map((sp) => (
                    <View
                      key={sp.key}
                      style={{
                        position: 'absolute',
                        left: sp.x + spriteDx,
                        top: sp.y + spriteDy,
                        width: sp.w,
                        height: sp.h,
                        backgroundColor: boxFg,
                      }}
                    />
                  ))}

                  {/* SUN: twinkling outer ray pixels */}
                  {cond.sprite === 'SUN' &&
                    [0, 1, 2, 3].map((i) => {
                      const angle = t * 1.8 + (i * Math.PI) / 2;
                      const rx = Math.round(23 + Math.cos(angle) * 20);
                      const ry = Math.round(17 + Math.sin(angle) * 15);
                      return (
                        <View
                          key={`ray-${i}`}
                          style={{
                            position: 'absolute',
                            left: rx,
                            top: ry,
                            width: 2,
                            height: 2,
                            backgroundColor: boxFg,
                            opacity: Math.sin(t * 6 + i) > -0.2 ? 1 : 0.25,
                          }}
                        />
                      );
                    })}

                  {/* CLOUD: drifting secondary pixel wisp */}
                  {cond.sprite === 'CLOUD' && (
                    <View
                      style={{
                        position: 'absolute',
                        left: Math.round(((t * 8) % 56) - 10),
                        top: 28,
                        width: 12,
                        height: 3,
                        backgroundColor: boxFg,
                        opacity: 0.7,
                      }}
                    />
                  )}

                  {/* RAIN & STORM: falling pixel raindrops */}
                  {(cond.sprite === 'RAIN' || cond.sprite === 'STORM') &&
                    [0, 1, 2, 3, 4, 5].map((i) => {
                      const speed = cond.sprite === 'STORM' ? 42 : 28;
                      const dropX = 6 + i * 7;
                      const dropY = 20 + Math.round(((t * speed + i * 5.3) % 16));
                      return (
                        <View
                          key={`drop-${i}`}
                          style={{
                            position: 'absolute',
                            left: dropX,
                            top: dropY,
                            width: 2,
                            height: 4,
                            backgroundColor: boxFg,
                          }}
                        />
                      );
                    })}

                  {/* SNOW: drifting pixel snowflakes */}
                  {cond.sprite === 'SNOW' &&
                    [0, 1, 2, 3, 4, 5, 6].map((i) => {
                      const fallY = Math.round(((t * 14 + i * 5.7) % 34));
                      const swayX = Math.round(4 + i * 6 + Math.sin(t * 2.5 + i * 1.4) * 3);
                      return (
                        <View
                          key={`snow-${i}`}
                          style={{
                            position: 'absolute',
                            left: swayX,
                            top: fallY,
                            width: 2,
                            height: 2,
                            backgroundColor: boxFg,
                          }}
                        />
                      );
                    })}
                </View>
                <View style={{ alignItems: 'flex-end', flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.clockBig, { color: boxFg, fontSize: 25, lineHeight: 27 }]}>
                    {data.tempC}°C
                  </Text>
                  <Text style={[styles.swLbl, { color: boxFg, fontSize: 9.5 }]}>{cond.label}</Text>
                  <Text style={[styles.miniHint, { color: boxFg, fontSize: 8.4, marginTop: 2 }]} numberOfLines={1}>
                    {tOs('weatherStats', { feels: data.feelsC, wind: data.windKmh, hum: data.humidity }, L)}
                  </Text>
                </View>
              </View>
            );
          })()}

          {/* 3-Day Mini Forecast */}
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {data.daily.map((d, i) => {
              const dc = decodeWmoWeather(d.code);
              return (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    borderWidth: 1.5,
                    borderColor: fg,
                    paddingVertical: 5,
                    paddingHorizontal: 4,
                    alignItems: 'center',
                  }}
                >
                  <Text style={[styles.swLbl, { color: fg, fontSize: 9 }]}>{dayTags[i]}</Text>
                  <Text style={[styles.miniHint, { color: fg, fontSize: 8.2, marginTop: 2 }]} numberOfLines={1}>
                    {dc.sprite}
                  </Text>
                  <Text style={[styles.swLbl, { color: fg, fontSize: 9.5, marginTop: 2 }]}>
                    {d.minC}°/{d.maxC}°
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

export function renderNotes(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const total = os.notes.length;
  const isTyping = os.noteDraft.length > 0 || os.multiTapKey !== null;
  const visibleCount = isTyping ? 4 : 5;
  const start = Math.max(0, Math.min(os.noteIdx - Math.floor((visibleCount - 1) / 2), Math.max(0, total - visibleCount)));
  const visible = os.notes.slice(start, start + visibleCount);

  return (
    <View style={styles.listWrap}>
      <View style={[styles.compHeader, { marginBottom: 4 }]}>
        <Text style={[styles.subHeader, { color: fg, marginBottom: 0, fontSize: 10 }]}>
          {tOs('notesTitle', { total }, L)}
        </Text>
        <Text style={[styles.listMeta, { color: fg, fontSize: 8.5 }]}>
          {os.noteDeleteConfirm ? tOs('notesConfirmDel', L) : tOs('notesNewBtn', L)}
        </Text>
      </View>

      {/* Scrollable Note Index */}
      <View style={{ flex: 1, justifyContent: 'flex-start', gap: 3 }}>
        {visible.map((note, idx) => {
          const absIdx = start + idx;
          const sel = absIdx === os.noteIdx;
          return (
            <Pressable
              key={note.id}
              onPress={() => {
                if (os.noteIdx !== absIdx) {
                  os.noteIdx = absIdx;
                  os.noteDeleteConfirm = false;
                  os.cb.onPlaySound?.('hit');
                } else {
                  os.triggerPressA();
                }
              }}
              style={[
                styles.listRow,
                {
                  flex: 1,
                  borderWidth: sel ? 1.5 : 1,
                  borderColor: fg,
                  backgroundColor: sel ? fg : 'transparent',
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  marginBottom: 0,
                },
              ]}
            >
              <Text style={[styles.listTxt, { color: sel ? bg : fg, fontSize: 10, lineHeight: 13 }]} numberOfLines={1}>
                {sel ? '▶ ' : '  '}
                {note.text}
              </Text>
              <Text style={[styles.listMeta, { color: sel ? bg : fg, fontSize: 8.2 }]}>{note.ts}</Text>
            </Pressable>
          );
        })}
      </View>

      {isTyping && (
        <View style={[styles.aiPromptBar, { borderColor: fg, backgroundColor: fg, marginTop: 4, paddingVertical: 4 }]}>
          <Text style={[styles.aiPromptTxt, { color: bg, fontSize: 9.5 }]} numberOfLines={1}>
            {`> ${os.noteDraft}_`}
          </Text>
        </View>
      )}
    </View>
  );
}

export function renderStats(os: RetroDeckOS, fg: string, _bg: string) {
  const carts = os.cb.getCartridges();
  const scores = os.cb.getHighScores();
  const entries = Object.entries(scores)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  const totalPts = entries.reduce((acc, [, v]) => acc + v, 0);
  const top4 = entries.slice(0, 4);

  return (
    <View style={styles.listWrap}>
      <Text style={[styles.subHeader, { color: fg }]}>
        {tOs('statsHeader', { played: entries.length, total: carts.length, pts: totalPts }, os.lang)}
      </Text>
      <View style={[styles.statRule, { backgroundColor: fg }]} />
      {top4.length === 0 ? (
        <Text style={[styles.emptyTxt, { color: fg }]}>
          {tOs('statsEmpty', os.lang)}
        </Text>
      ) : (
        top4.map(([id, val], idx) => {
          const title = carts.find((c) => c.id === id)?.title || id;
          return (
            <View key={id} style={styles.listRow}>
              <Text style={[styles.listTxt, { color: fg }]}>
                #{idx + 1} {title}
              </Text>
              <Text style={[styles.listMeta, { color: fg }]}>{val}</Text>
            </View>
          );
        })
      )}
    </View>
  );
}

export function renderTerm(os: RetroDeckOS, fg: string, bg: string) {
  const visibleLines = os.termShowLogo
    ? os.termOut.slice(0, 6)
    : os.termOut.slice(os.termScroll, os.termScroll + 14);

  return (
    <View style={styles.listWrap}>
      {/* Full-Screen Scrollable Unix Terminal Output */}
      <View
        style={[
          styles.termScreen,
          {
            borderColor: fg,
            flexDirection: 'row',
            alignItems: os.termShowLogo ? 'center' : 'flex-start',
            justifyContent: os.termShowLogo ? 'center' : 'flex-start',
          },
        ]}
      >
        {os.termShowLogo && (
          <View style={[styles.neoConsole, { borderColor: fg }]}>
            <View style={[styles.neoLcd, { borderColor: fg, backgroundColor: fg }]}>
              <Text style={[styles.neoLcdTxt, { color: bg }]}>RD-OS</Text>
            </View>
            <View style={styles.neoControls}>
              <View style={styles.neoDpad}>
                <View style={[styles.neoDpadV, { backgroundColor: fg }]} />
                <View style={[styles.neoDpadH, { backgroundColor: fg }]} />
              </View>
              <View style={styles.neoBtns}>
                <View style={[styles.neoBtnDot, { backgroundColor: fg }]} />
                <View style={[styles.neoBtnDot, { backgroundColor: fg, marginTop: -4 }]} />
              </View>
            </View>
          </View>
        )}
        <View
          style={
            os.termShowLogo
              ? { justifyContent: 'center', flexShrink: 1 }
              : { flex: 1, justifyContent: 'flex-start', width: '100%' }
          }
        >
          {visibleLines.map((line, i) => (
            <Text
              key={i}
              style={[
                styles.termLine,
                {
                  color: fg,
                  flexShrink: 1,
                  fontSize: 9.5,
                  lineHeight: 11.5,
                },
              ]}
              numberOfLines={os.termShowLogo ? 1 : 2}
              ellipsizeMode="tail"
            >
              {line}
            </Text>
          ))}
        </View>
      </View>

      {/* Live Interactive Shell Prompt Bar */}
      <Pressable
        onPress={() => os.cb.onRequestKeyboard?.(true)}
        style={[styles.aiPromptBar, { borderColor: fg, backgroundColor: fg, paddingVertical: 4 }]}
      >
        <Text style={[styles.aiPromptTxt, { color: bg, fontSize: 9.8 }]} numberOfLines={1}>
          {`root@rd:${os.termCwd}$ ${os.termInput || tOs('termPromptHint', os.lang)}`}
        </Text>
      </Pressable>
    </View>
  );
}
