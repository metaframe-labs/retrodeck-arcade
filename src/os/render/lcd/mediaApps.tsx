import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SOMA_CHANNELS, somaRadioService } from '../../../services/somaRadioService';
import { APP_ICONS, gameIcon, titleCase } from '../../../hardware/carts';
import { Dial, Empty, faint, Level, List, Pad, Scale, Scroll, Tabs, Txt } from '../../../hardware/lcd';
import type { Lcd } from '../../../hardware/lcd';
import { pickLang } from '../../../i18n/retroI18n';
import type { RetroLang } from '../../../i18n/retroI18n';
import { CALC_KEYS, COMPOSER_KEYS, decodeWmoWeather, PAINT_ARTWORKS } from '../../retroOsData';
import type { WeatherSpriteKey } from '../../retroOsData';
import { execPaintBarAction } from '../../engine/retroOsInput';
import type { RetroDeckOS } from '../../RetroDeckOS';
import { sample, tidy, tidyName } from './lcdText';

const two = (n: number) => String(n).padStart(2, '0');
const tabular = { fontVariant: ['tabular-nums' as const], letterSpacing: 0 };

// --- Radio -------------------------------------------------------------------------------------

const FREQS = SOMA_CHANNELS.map((c) => parseFloat(c.freq)).filter((f) => f > 60);
const LOW = Math.floor(Math.min(...FREQS)) - 1;
const HIGH = Math.ceil(Math.max(...FREQS)) + 1;
const BARS = Array.from({ length: 28 }, (_, i) => i);

export function renderRadio(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const channel = somaRadioService.getChannel();
  const playing = somaRadioService.getIsPlaying();
  const song = somaRadioService.getCurrentSong();
  const volume = somaRadioService.getVolume();
  const state = playing ? pickLang(L, 'On air', 'Yayında') : somaRadioService.getIsLoading() ? pickLang(L, 'Tuning', 'Aranıyor') : pickLang(L, 'Off', 'Kapalı');
  const line = song?.title ? (song.artist ? `${song.title}, ${song.artist}` : song.title) : channel.description;
  return (
    <Pressable style={{ flex: 1, justifyContent: 'space-between' }} accessibilityRole="button" accessibilityLabel={`${tidyName(channel.name)}, ${state}`} onPress={() => os.triggerPressA()}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt size={68} color={fg} style={tabular}>{channel.freq.replace(/\s*FM/i, '')}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: fg, backgroundColor: playing ? fg : bg }} />
          <Txt size={17} color={fg}>{state}</Txt>
        </View>
      </View>
      <Scale at={(parseFloat(channel.freq) - LOW) / (HIGH - LOW)} {...lcd} />
      <View>
        <Txt size={28} fit color={fg}>{tidyName(channel.name)}</Txt>
        <Txt size={16} lines={2} color={fg} style={{ minHeight: 40 }}>{line}</Txt>
      </View>
      <View style={{ height: 34, flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
        {BARS.map((i) => (
          <View key={i} style={{ flex: 1, height: 34, borderRadius: 2, backgroundColor: fg, transformOrigin: 'bottom', transform: [{ scaleY: playing ? 0.12 + 0.88 * Math.abs(Math.sin(os.uptime * (3 + (i % 5) * 0.7) + i * 1.7) * Math.sin(i * 0.6 + os.uptime)) : 0.06 }] }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={volume > 0 ? 'volume-high' : 'volume-mute'} size={20} color={fg} />
        <Level value={volume} {...lcd} style={{ flex: 1 }} />
        <Txt size={17} color={fg} style={[tabular, { width: 34, textAlign: 'right' }]}>{Math.round(volume * 100)}</Txt>
      </View>
    </Pressable>
  );
}

// --- Calculator --------------------------------------------------------------------------------

const SIGNS: Record<string, string> = { '*': '×', '/': '÷', '-': '−' };
const sign = (k: string) => SIGNS[k] ?? k;

export function renderCalc(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const press = (k: string) => {
    os.pressCalcKey(k);
    os.cb.onPlaySound?.('hit');
  };
  const label = (k: string) => (k === 'DEL' ? pickLang(os.lang, 'Del', 'Sil') : sign(k));
  const isLit = (k: string) => os.calcOp === k;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: os.isNumericDeckActive ? 1 : 0, justifyContent: 'center', marginBottom: 6 }}>
        <Txt size={18} color={fg} style={{ textAlign: 'right' }}>{os.calcAcc !== null && os.calcOp ? `${os.calcAcc} ${sign(os.calcOp)}` : ' '}</Txt>
        <Txt size={os.isNumericDeckActive ? 72 : 54} fit color={fg} style={[tabular, { textAlign: 'right' }]}>{os.calcDisplay}</Txt>
      </View>
      {os.isNumericDeckActive ? (
        // The digits are on the deck below, so the glass only shows what it lacks.
        <View style={{ height: 52 }}>
          <Pad rows={[['+', '-', '*', '/', '.', '='].map((k) => ({ id: k, label: sign(k), lit: isLit(k) }))]} onPress={press} {...lcd} />
        </View>
      ) : (
        <Pad
          rows={CALC_KEYS.map((row) => row.map((k) => ({ id: k, label: label(k), lit: isLit(k) })))}
          selected={CALC_KEYS[os.calcR]?.[os.calcC]}
          onPress={(k, r, c) => {
            os.calcR = r;
            os.calcC = c;
            press(k);
          }}
          {...lcd}
        />
      )}
    </View>
  );
}

// --- Clock -------------------------------------------------------------------------------------

const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  tr: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
};
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
};
const dayIn = (days: number, L: RetroLang) => DAYS[L][(new Date().getDay() + days) % 7];

const span = (sec: number, decimals: number) => {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(decimals);
  return m > 0 ? `${m}:${s.padStart(decimals ? decimals + 3 : 2, '0')}` : s;
};

export function renderClock(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const d = new Date();
  const date = L === 'tr' ? `${d.getDate()} ${MONTHS.tr[d.getMonth()]} ${DAYS.tr[d.getDay()]}` : `${DAYS.en[d.getDay()]} ${d.getDate()} ${MONTHS.en[d.getMonth()]}`;
  const center = { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        items={[
          { id: 'clk' as const, label: pickLang(L, 'Time', 'Saat') },
          { id: 'sw' as const, label: pickLang(L, 'Stopwatch', 'Kronometre') },
          { id: 'cd' as const, label: pickLang(L, 'Timer', 'Sayaç') },
        ]}
        active={os.clockTab}
        onSelect={(id) => {
          os.clockTab = id;
          os.cb.onPlaySound?.('hit');
        }}
        {...lcd}
      />
      {os.clockTab === 'clk' ? (
        <Pressable style={center} onPress={() => os.triggerPressA()}>
          {os.clockFace === 'analog' ? (
            <Dial size={196} hours={d.getHours()} minutes={d.getMinutes()} seconds={d.getSeconds()} {...lcd} />
          ) : (
            <>
              <Txt size={104} fit color={fg} style={tabular}>{two(d.getHours())}:{two(d.getMinutes())}</Txt>
              <Level value={d.getSeconds() / 60} steps={30} height={12} {...lcd} style={{ width: 284, marginVertical: 8 }} />
            </>
          )}
          <Txt size={20} color={fg} style={{ marginTop: 10 }}>{date}</Txt>
        </Pressable>
      ) : os.clockTab === 'sw' ? (
        <Pressable style={center} onPress={() => os.triggerPressA()}>
          <Txt size={84} fit color={fg} style={tabular}>{span(os.swTime, 2)}</Txt>
          <Txt size={20} color={fg} style={tabular}>
            {os.swLap > 0 ? `${pickLang(L, 'Lap', 'Tur')} ${span(os.swLap, 2)}` : os.swRunning ? pickLang(L, 'Running', 'Çalışıyor') : pickLang(L, 'Stopped', 'Durdu')}
          </Txt>
        </Pressable>
      ) : (
        <Pressable style={center} onPress={() => os.triggerPressA()}>
          <Dial size={216} share={os.cdAlarmActive ? (Math.floor(os.uptime * 3) % 2) : os.cdRemaining / os.cdPresetSec} {...lcd}>
            <Txt size={54} color={fg} style={tabular}>{span(Math.ceil(os.cdRemaining), 0)}</Txt>
            <Txt size={17} color={fg}>
              {os.cdAlarmActive ? pickLang(L, 'Time is up', 'Süre bitti') : os.cdRunning ? pickLang(L, 'Running', 'Çalışıyor') : pickLang(L, 'Ready', 'Hazır')}
            </Txt>
          </Dial>
        </Pressable>
      )}
    </View>
  );
}

// --- Melody ------------------------------------------------------------------------------------

const STEPS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** Height of a note on the roll in half tones, null for a rest. */
function pitch(token: string): number | null {
  const m = token.toLowerCase().match(/^\d*\.?([a-g])(#?)(\d?)/);
  return m ? STEPS[m[1]] + (m[2] ? 1 : 0) + 12 * Number(m[3] || 1) : null;
}
const beats = (token: string) => Math.max(1, Math.min(4, 16 / (parseInt(token, 10) || 8)));

function Roll({ tokens, playing, ink, paper }: Lcd & { tokens: string[]; playing: number }) {
  const [height, setHeight] = useState(0);
  const COUNT = 20;
  const start = playing >= 0 ? Math.max(0, Math.min(tokens.length - COUNT, playing - 8)) : Math.max(0, tokens.length - COUNT);
  const shown = tokens.slice(start, start + COUNT);
  const all = tokens.map(pitch).filter((p): p is number => p !== null);
  const low = Math.min(...all);
  const spread = Math.max(6, Math.max(...all) - low);
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 3 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {shown.map((t, i) => {
        const p = pitch(t);
        const on = start + i === playing;
        return (
          <View key={start + i} style={{ flexGrow: beats(t), flexBasis: 0, maxWidth: 40, height: '100%', borderRadius: 3, backgroundColor: on ? faint({ ink, paper }, 0.18) : undefined }}>
            {p === null || !height ? null : <View style={{ position: 'absolute', left: 0, right: 0, height: 12, borderRadius: 4, bottom: ((p - low) / spread) * (height - 12), backgroundColor: ink }} />}
          </View>
        );
      })}
    </View>
  );
}

export function renderSynth(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const isPro = os.cb.getIsPro?.() ?? false;
  if (os.synthMode === 'list') {
    return (
      <List
        rows={os.songs.map((s, i) => {
          const custom = os.isCustomTune(i);
          return {
            id: String(i),
            label: custom ? tidy(s.title).replace(/^My tune/, pickLang(L, 'My tune', 'Melodim')) : tidyName(s.title),
            value: i === os.ringtoneIdx ? pickLang(L, 'Ringtone', 'Zil sesi') : custom && !isPro ? 'Pro' : custom && !s.notes.trim() ? pickLang(L, 'Empty', 'Boş') : undefined,
          };
        })}
        index={os.synthListIdx}
        onSelect={(i) => {
          os.synthListIdx = i;
          os.synthClearConfirm = false;
          os.cb.onPlaySound?.('hit');
        }}
        onOpen={() => os.triggerPressA()}
        {...lcd}
      />
    );
  }
  const song = os.songs[os.songIdx];
  const custom = os.isCustomTune();
  const tokens = song.notes.trim().split(/\s+/).filter(Boolean);
  const playing = os.melodyPlaying ? os.melodyEvents.findIndex((e) => os.melodyTimer >= e.startSec && os.melodyTimer < e.startSec + e.durationSec) : -1;
  const label = (k: { label: string; token: string }) =>
    k.token === 'PLAY' ? (os.melodyPlaying ? pickLang(L, 'Stop', 'Dur') : pickLang(L, 'Play', 'Çal'))
    : k.token === 'SONG' ? pickLang(L, 'List', 'Liste')
    : k.token === 'RING' ? pickLang(L, 'Ring', 'Zil')
    : k.token === 'DEL' ? pickLang(L, 'Del', 'Sil')
    : k.token.replace(/^\d+/, '').replace(/1$/, '').toUpperCase();
  const keys = COMPOSER_KEYS.map((k) => ({ id: k.token, label: label(k) }));
  const locked = custom && !isPro;
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Txt size={26} fit color={fg} style={{ flex: 1 }}>{tidyName(song.title)}</Txt>
        <Txt size={16} color={fg}>{song.bpm} bpm</Txt>
      </View>
      <View style={{ flex: 1 }}>
        {locked || tokens.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Txt size={19} lines={2} color={fg}>
              {locked ? pickLang(L, 'Your own melodies need Pro', 'Kendi melodilerin için Pro gerekli') : pickLang(L, 'Press a note to begin', 'Başlamak için bir notaya bas')}
            </Txt>
          </View>
        ) : <Roll tokens={tokens} playing={playing} {...lcd} />}
      </View>
      <View style={{ height: 142 }}>
        <Pad
          rows={[0, 4, 8].map((s) => keys.slice(s, s + 4))}
          selected={COMPOSER_KEYS[os.synthIdx]?.token}
          onPress={(_, r, c) => {
            os.synthIdx = r * 4 + c;
            os.triggerPressA();
          }}
          {...lcd}
        />
      </View>
    </View>
  );
}

// --- Paint -------------------------------------------------------------------------------------

function Board({ os, ink, paper }: Lcd & { os: RetroDeckOS }) {
  const [room, setRoom] = useState(0);
  const cell = Math.min(18, Math.floor(room / os.paintH));
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      {cell > 0 ? (
        <View style={{ backgroundColor: faint({ ink, paper }, 0.08), borderRadius: 4, overflow: 'hidden' }}>
          {os.paintGrid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((on, c) => {
                const here = !os.paintOnBar && r === os.paintR && c === os.paintC;
                return (
                  <View key={c} style={{ width: cell, height: cell, padding: 0.5 }}>
                    <View style={{ flex: 1, borderRadius: 2, backgroundColor: on ? ink : faint({ ink, paper }, 0.1), borderWidth: here ? 3 : 0, borderColor: on ? faint({ ink, paper }, 0.45) : ink }} />
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function renderPaint(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const title = os.paintTitle === 'BLANK CANVAS' ? pickLang(L, 'Empty page', 'Boş sayfa')
    : os.paintTitle === 'CUSTOM ART' ? pickLang(L, 'My drawing', 'Çizimim')
    : `${tidyName(os.paintTitle)} ${os.paintArtIdx + 1}/${PAINT_ARTWORKS.length}`;
  const bar = [pickLang(L, 'Previous', 'Önceki'), pickLang(L, 'Next', 'Sonraki'), pickLang(L, 'Invert', 'Ters'), pickLang(L, 'Clear', 'Temizle')];
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <Txt size={20} color={fg}>{title}</Txt>
      <Board os={os} {...lcd} />
      <View style={{ height: 42 }}>
        <Pad
          rows={[bar.map((label, i) => ({ id: String(i), label }))]}
          selected={os.paintOnBar ? String(os.paintBarIdx) : undefined}
          onPress={(id) => {
            os.paintOnBar = true;
            os.paintBarIdx = Number(id);
            os.cb.onPlaySound?.(execPaintBarAction(os, Number(id)));
          }}
          {...lcd}
        />
      </View>
    </View>
  );
}

// --- Weather -----------------------------------------------------------------------------------

const SKY: Record<WeatherSpriteKey, keyof typeof Ionicons.glyphMap> = { SUN: 'sunny', CLOUD: 'cloud', RAIN: 'rainy', STORM: 'thunderstorm', SNOW: 'snow' };
const SKY_TR: Record<string, string> = {
  'CLEAR SKY': 'Açık', 'MAINLY CLEAR': 'Az bulutlu', CLOUDY: 'Bulutlu', FOGGY: 'Sisli', RAIN: 'Yağmurlu', SNOW: 'Karlı', SHOWERS: 'Sağanak', 'SNOW SHWR': 'Kar sağanağı', THUNDERSTORM: 'Fırtına', OVERCAST: 'Kapalı',
};
const SKY_EN: Record<string, string> = { 'SNOW SHWR': 'Snow showers' };

export function renderWeather(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const data = os.weatherData;
  const typing = os.multiTapKey !== null || (data !== null && os.weatherQuery.trim().toLowerCase() !== data.city.trim().toLowerCase());
  const city = typing || !data ? os.weatherQuery : tidyName(data.city);
  if (os.weatherError || !data) {
    return (
      <Empty
        icon={APP_ICONS.weather}
        ink={fg}
        title={os.weatherError ? pickLang(L, 'No forecast', 'Hava alınamadı') : pickLang(L, 'One moment', 'Bir saniye')}
        text={os.weatherError ? tidy(os.weatherError) : city}
      />
    );
  }
  const sky = decodeWmoWeather(data.code);
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <Txt size={26} fit color={fg}>{city}{os.weatherLoading ? ' …' : ''}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt size={96} color={fg} style={tabular}>{data.tempC}°</Txt>
        <Ionicons name={SKY[sky.sprite]} size={104} color={fg} />
      </View>
      <View>
        <Txt size={22} color={fg}>{L === 'tr' ? SKY_TR[sky.label] ?? sky.label : SKY_EN[sky.label] ?? tidy(sky.label)}</Txt>
        <Txt size={15} fit color={fg}>
          {pickLang(L, `Feels ${data.feelsC}°, wind ${data.windKmh} km/h, humidity ${data.humidity}%`, `Hissedilen ${data.feelsC}°, rüzgâr ${data.windKmh} km/sa, nem %${data.humidity}`)}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {data.daily.map((day, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 8, backgroundColor: faint(lcd, 0.12) }}>
            <Txt size={14} color={fg}>{i === 0 ? pickLang(L, 'Tomorrow', 'Yarın') : dayIn(i + 1, L)}</Txt>
            <Ionicons name={SKY[decodeWmoWeather(day.code).sprite]} size={26} color={fg} />
            <Txt size={16} color={fg} style={tabular}>{day.maxC}° {day.minC}°</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

// --- Notes -------------------------------------------------------------------------------------

export function renderNotes(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const typing = os.noteDraft.length > 0 || os.multiTapKey !== null;
  const note = os.notes[os.noteIdx];
  if (!note && !typing) {
    return <Empty icon={APP_ICONS.notes} ink={fg} title={pickLang(os.lang, 'No notes', 'Not yok')} text={pickLang(os.lang, 'Press A to write one', 'Yazmak için A')} />;
  }
  return (
    <View style={{ flex: 1, gap: 8 }}>
      {/* The chosen note in full, the others by their first words. */}
      <View style={{ minHeight: 84, borderRadius: 8, padding: 10, backgroundColor: faint(lcd, 0.12) }}>
        <Txt size={20} lines={4} color={fg}>{typing ? `${os.noteDraft}|` : tidy(sample(note.text, os.lang))}</Txt>
      </View>
      <List
        rows={os.notes.map((n) => ({ id: n.id, label: tidy(sample(n.text, os.lang)) }))}
        index={os.noteIdx}
        onSelect={(i) => {
          os.noteIdx = i;
          os.noteDeleteConfirm = false;
          os.cb.onPlaySound?.('hit');
        }}
        onOpen={() => os.triggerPressA()}
        {...lcd}
      />
    </View>
  );
}

// --- Scores ------------------------------------------------------------------------------------

export function renderStats(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const carts = os.cb.getCartridges();
  const entries = os.getScoreEntries();
  if (!entries.length) return <Empty icon={APP_ICONS.stats} ink={fg} title={pickLang(L, 'No scores yet', 'Skor yok')} text={pickLang(L, 'Play a game first', 'Önce bir oyun oyna')} />;
  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  return (
    <View style={{ flex: 1 }}>
      <Txt size={60} fit color={fg} style={tabular}>{total}</Txt>
      <Txt size={17} color={fg} style={{ marginBottom: 6 }}>{pickLang(L, `Points from ${entries.length} games`, `${entries.length} oyundan toplam puan`)}</Txt>
      <List
        rows={entries.map(([id, v]) => ({ id, label: titleCase(carts.find((c) => c.id === id)?.title ?? id), value: String(v), icon: gameIcon(id) }))}
        index={Math.min(os.statsIdx, entries.length - 1)}
        onSelect={(i) => {
          os.statsIdx = i;
          os.cb.onPlaySound?.('hit');
        }}
        onOpen={() => os.triggerPressA()}
        ink={fg}
        paper={bg}
      />
    </View>
  );
}

// --- Terminal ----------------------------------------------------------------------------------

export function renderTerm(os: RetroDeckOS, fg: string, bg: string) {
  const last = Math.max(0, os.termOut.length - 14);
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <Scroll progress={last ? os.termScroll / last : 1} follow={os.termOut.length}>
        {os.termOut.map((line, i) => (
          // Command output is laid out in columns, so this is the one screen with a typewriter face.
          <Text key={i} allowFontScaling={false} style={{ fontFamily: 'monospace', fontSize: 14, lineHeight: 20, color: fg }}>{line}</Text>
        ))}
      </Scroll>
      <Pressable accessibilityRole="button" onPress={() => os.cb.onRequestKeyboard?.(true)} style={{ height: 38, borderRadius: 8, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: fg }}>
        <Txt size={17} color={bg}>{os.termInput || pickLang(os.lang, 'Write a command', 'Komut yaz')}</Txt>
      </Pressable>
    </View>
  );
}
