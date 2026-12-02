import React from 'react';
import { View, Text, Platform, Image, ScrollView, Pressable, Linking } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RetroAudioEngine, KEYPAD_SOUND_STYLES } from '../../audio/RetroAudioEngine';
import { getProviderEndpoint, getProviderMeta, getProviderModel } from '../../services/byokAiService';
import { styles } from '../retroOsStyles';
import {
  DIAL_KEYS,
  NOKIA_OPERATORS,
  NOKIA_PROFILES,
  NOKIA_SMS_TONES,
  PIC_BANNERS,
  POSTCARD_STAMPS,
  REAL_POSTCARDS,
} from '../retroOsData';
import { tOs } from '../../i18n/retroI18n';
import type { RetroDeckOS } from '../RetroDeckOS';

const WAP_LINE_HEIGHT = 14;

const WapPageContent: React.FC<{ os: RetroDeckOS; color: string }> = ({ os, color }) => {
  const lines = os.wapLines;
  const scrollIndex = os.wapScroll;
  const scrollRef = React.useRef<ScrollViewInstance>(null);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ y: scrollIndex * WAP_LINE_HEIGHT, animated: false });
  }, [lines, scrollIndex]);

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, borderWidth: 1.5, borderColor: color, borderRadius: 3, marginBottom: 2, overflow: 'hidden' }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-start', paddingHorizontal: 7, paddingVertical: 5 }}
      scrollEnabled={false}
      onLayout={(event) => {
        const contentHeight = event.nativeEvent.layout.height - 13;
        os.wapVisibleLines = Math.max(1, Math.floor(contentHeight / WAP_LINE_HEIGHT));
      }}
    >
      {lines.map((line, i) => (
        <Text key={`${i}-${line}`} style={[styles.aiChatLine, { color, fontSize: 10, lineHeight: WAP_LINE_HEIGHT }]} numberOfLines={1}>
          {line}
        </Text>
      ))}
    </ScrollView>
  );
};

export function renderWap(os: RetroDeckOS, fg: string, bg: string) {
  const rawUrl = (os.wapUrl || '').trim();
  const fullUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl || 'example.com'}`;
  const strippedUrl = os.wapUrl.replace(/^https?:\/\/(www\.)?/i, '');
  const cleanHost = strippedUrl.length > 26 ? strippedUrl.slice(-26) : strippedUrl;

  return (
    <View style={[styles.listWrap, { gap: 3 }]}>
      {/* Top WAP Address Bar */}
      <View
        style={[
          styles.aiPromptBar,
          {
            borderColor: fg,
            backgroundColor: fg,
            borderRadius: 2,
            paddingHorizontal: 7,
            paddingVertical: 3.5,
            marginBottom: 0,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1, marginRight: 6 }}>
          <Ionicons name="globe-outline" size={11} color={bg} />
          <Text style={[styles.aiPromptTxt, { color: bg, fontSize: 9.2, flex: 1 }]} numberOfLines={1}>
            {os.wapLoading ? tOs('wapConnecting', os.lang) : `WAP://${cleanHost}`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Pressable
            onPress={() => {
              Linking.openURL(fullUrl).catch(() => {});
              os.cb.onPlaySound?.('score');
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 2,
              backgroundColor: bg,
              paddingHorizontal: 5,
              paddingVertical: 1,
              borderRadius: 2,
            }}
          >
            <Text style={[styles.aiPromptTxt, { color: fg, fontSize: 7.5, fontWeight: '900' }]}>
              WEB
            </Text>
            <Ionicons name="open-outline" size={8.5} color={fg} />
          </Pressable>
          <Text style={[styles.aiPromptTxt, { color: bg, fontSize: 8.5, fontVariant: ['tabular-nums'] }]}>
            {os.wapScroll + 1}/{os.wapLines.length}
          </Text>
        </View>
      </View>

      {/* WML content fills the screen frame and scrolls through all page lines */}
      <WapPageContent os={os} color={fg} />

      <Text style={[styles.miniHint, { color: fg, fontSize: 8.2, fontWeight: '900', textAlign: 'center', marginTop: 0 }]} numberOfLines={1}>
        {tOs('wapHint', os.lang)}
      </Text>
    </View>
  );
}

export function renderAiApp(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const pid = os.byokConfig.activeProvider;
  const meta = getProviderMeta(pid);
  const hasKey = !meta.requiresKey || Boolean(os.byokConfig.keys[pid]?.trim());
  const rawKey = os.byokConfig.keys[pid] || '';
  const maskedKey = rawKey
    ? rawKey.length > 8
      ? `${rawKey.slice(0, 5)}...${rawKey.slice(-3)}`
      : tOs('aiSetMasked', L)
    : tOs('aiNotSet', L);

  return (
    <View style={styles.listWrap}>
      <View style={styles.aiTabsRow}>
        <Pressable
          onPress={() => {
            os.aiTab = 'chat';
            os.cb.onPlaySound?.('hit');
          }}
          style={[
            styles.aiTabPill,
            {
              borderColor: fg,
              backgroundColor: os.aiTab === 'chat' ? fg : 'transparent',
            },
          ]}
        >
          <Text style={[styles.aiTabTxt, { color: os.aiTab === 'chat' ? bg : fg }]}>
            {tOs('aiTabChatLabel', L)} ({meta.shortName})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            os.aiTab = 'byok';
            os.cb.onPlaySound?.('hit');
          }}
          style={[
            styles.aiTabPill,
            {
              borderColor: fg,
              backgroundColor: os.aiTab === 'byok' ? fg : 'transparent',
            },
          ]}
        >
          <Text style={[styles.aiTabTxt, { color: os.aiTab === 'byok' ? bg : fg }]}>
            {tOs('aiTabByokLabel', L)} [{hasKey ? tOs('aiKeyOk', L) : tOs('aiNoKey', L)}]
          </Text>
        </Pressable>
      </View>

      {os.aiTab === 'chat' ? (
        <View style={{ flex: 1, justifyContent: 'space-between', gap: 4 }}>
          <View style={[styles.aiChatBox, { borderColor: fg, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 4, overflow: 'hidden' }]}>
            {os.chatLines.slice(os.chatScroll, os.chatScroll + 11).map((line, idx) => (
              <Text
                key={idx}
                style={[styles.aiChatLine, { color: fg, fontSize: 8.8, lineHeight: 11.5 }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {line}
              </Text>
            ))}
          </View>

          <Pressable
            onPress={() => {
              os.cb.onRequestKeyboard?.(true);
              os.cb.onPlaySound?.('hit');
            }}
            style={[styles.aiPromptBar, { borderColor: fg, backgroundColor: fg, borderRadius: 2, paddingVertical: 4 }]}
          >
            <Text style={[styles.aiPromptTxt, { color: bg, fontSize: 9.5 }]} numberOfLines={1}>
              {os.aiLoading
                ? `> ${tOs('aiThinkingTag', { name: meta.shortName }, L)}`
                : `> ${os.aiPrompt || tOs('aiPromptPlaceholder', L)}`}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {[
            `${tOs('aiByokProvider', L)}: < ${meta.name.toUpperCase()} >`,
            meta.requiresKey
              ? `${tOs('aiByokKey', L)}: ${maskedKey}`
              : `URL: ${getProviderEndpoint(pid, os.byokConfig)}`,
            `${tOs('aiByokModel', L)}: ${getProviderModel(pid, os.byokConfig)}`,
            tOs('aiByokBack', L),
          ].map((rowLabel, rIdx) => {
            const sel = rIdx === os.byokRow;
            return (
              <Pressable
                key={rIdx}
                onPress={() => {
                  if (os.byokRow !== rIdx) {
                    os.byokRow = rIdx;
                    os.cb.onPlaySound?.('hit');
                  } else {
                    os.triggerPressA();
                  }
                }}
                style={[
                  styles.setupRow,
                  { borderColor: fg, backgroundColor: sel ? fg : 'transparent' },
                ]}
              >
                <Text style={[styles.setupTxt, { color: sel ? bg : fg }]} numberOfLines={1}>
                  {sel ? '> ' : '  '}
                  {rowLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function renderPhone(os: RetroDeckOS, fg: string, bg: string) {
  if (os.callState === 'warranty') {
    const lifeMins = String(Math.floor(os.uptime / 60)).padStart(2, '0');
    const lifeSecs = String(Math.floor(os.uptime % 60)).padStart(2, '0');
    const pages = [
      { hdr: '1/5 SERIAL NO:', val: '350993103310008', sub: 'NHM-5NX FINLAND' },
      { hdr: '2/5 MADE DATE:', val: '092000', sub: 'SALO FACTORY FI' },
      { hdr: '3/5 PURCHASING:', val: '112026', sub: 'ORIGINAL OWNER' },
      { hdr: '4/5 REPAIRED:', val: '0000', sub: 'INDESTRUCTIBLE 3310' },
      { hdr: '5/5 LIFE TIMER:', val: `0000:${lifeMins}:${lifeSecs}`, sub: 'TOTAL ACTIVE TIME' },
    ];
    const p = pages[os.warrantyPage];
    return (
      <View style={styles.centerBox}>
        <View style={[styles.swBox, { borderColor: fg, width: '92%' }]}>
          <Text style={[styles.swLbl, { color: fg, marginBottom: 4 }]}>
            *#WAR0ANTY# ({p.hdr})
          </Text>
          <Text style={[styles.calcNum, { color: fg, textAlign: 'center' }]}>
            {p.val}
          </Text>
          <Text style={[styles.clockDate, { color: fg, marginTop: 4, marginBottom: 2 }]}>
            {p.sub}
          </Text>
        </View>
        <Text style={[styles.miniHint, { color: fg }]}>
          {tOs('phoneWarrantyHint', os.lang)}
        </Text>
      </View>
    );
  }

  if (os.callState !== 'idle') {
    return (
      <View style={styles.centerBox}>
        <View style={[styles.swBox, { borderColor: fg, width: '90%' }]}>
          <Text style={[styles.swLbl, { color: fg, marginBottom: 4 }]}>
            {os.callState === 'ringing'
              ? tOs('phoneIncoming', os.lang)
              : os.callState === 'connected'
              ? `${os.lang === 'tr' ? 'ARANIYOR...' : 'CALLING...'} 00:${String(Math.floor(os.callTimer)).padStart(2, '0')}`
              : os.callTitle === 'CEVAP YOK' || os.callTitle === 'NO ANSWER'
              ? (os.lang === 'tr' ? 'HAT MESGUL / CEVAPSIZ' : 'CALL ENDED')
              : tOs('phoneService', os.lang)}
          </Text>
          <Text style={[styles.calcNum, { color: fg, textAlign: 'center' }]}>
            {os.callTitle}
          </Text>
          <Text style={[styles.clockDate, { color: fg, marginTop: 4, marginBottom: 4 }]}>
            {os.callSub}
          </Text>
        </View>
        <Text style={[styles.miniHint, { color: fg }]}>
          {os.callState === 'ringing'
            ? tOs('phoneRingHint', os.lang)
            : tOs('phoneEndHint', os.lang)}
        </Text>
      </View>
    );
  }

  if (os.isNumericDeckActive) {
    const blink = Math.floor(os.uptime * 2.5) % 2 === 0;
    return (
      <View style={styles.calcWrap}>
        <View style={styles.compHeader}>
          <Text style={[styles.compTitle, { color: fg }]}>{tOs('phoneDialTitle', os.lang)}</Text>
          <Text style={[styles.compBpm, { color: fg }]}>[NUM PAD]</Text>
        </View>
        <View
          style={[
            styles.swBox,
            {
              borderColor: fg,
              flex: 1,
              width: '100%',
              justifyContent: 'center',
              marginBottom: 4,
            },
          ]}
        >
          <Text
            style={[
              styles.clockBig,
              {
                color: fg,
                fontSize: os.dialBuffer.length > 10 ? 16 : 22,
                textAlign: 'center',
                letterSpacing: 1.5,
              },
            ]}
            numberOfLines={1}
          >
            {os.dialBuffer ? `${os.dialBuffer}${blink ? '_' : ' '}` : blink ? '_' : ' '}
          </Text>
          {!os.dialBuffer && (
            <Text style={[styles.miniHint, { color: fg, opacity: 0.75, marginTop: 4 }]}>
              {tOs('phoneDialPrompt', os.lang)}
            </Text>
          )}
        </View>
        <Text style={[styles.miniHint, { color: fg, textAlign: 'center' }]} numberOfLines={1}>
          {tOs('phoneDialHint', os.lang)}
        </Text>
      </View>
    );
  }

  const T9_SUB: Record<string, string> = {
    '1': '∞',
    '2': 'ABC',
    '3': 'DEF',
    '4': 'GHI',
    '5': 'JKL',
    '6': 'MNO',
    '7': 'PQRS',
    '8': 'TUV',
    '9': 'WXYZ',
    '0': '+',
  };
  const monoFont = Platform.OS === 'ios' ? 'Courier' : 'monospace';
  const operatorLabel = NOKIA_OPERATORS[os.operatorIdx] || 'GSM';

  return (
    <View style={[styles.calcWrap, { gap: 5 }]}>
      {/* Pro Two-Line Dialer LCD */}
      <View
        style={{
          borderWidth: 1.8,
          borderColor: fg,
          borderRadius: 4,
          paddingHorizontal: 10,
          paddingVertical: 5,
          justifyContent: 'space-between',
          minHeight: 46,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 3,
              backgroundColor: fg,
              paddingHorizontal: 5,
              paddingVertical: 1,
              borderRadius: 2,
            }}
          >
            <Ionicons name="call" size={8} color={bg} />
            <Text style={{ fontFamily: monoFont, fontSize: 7.5, fontWeight: '900', color: bg, letterSpacing: 0.5 }}>
              TEL
            </Text>
          </View>
          <Text
            style={{
              fontFamily: monoFont,
              fontSize: 8,
              fontWeight: '800',
              color: fg,
              opacity: 0.75,
            }}
            numberOfLines={1}
          >
            {operatorLabel}
          </Text>
        </View>

        <Text
          style={{
            fontFamily: monoFont,
            color: fg,
            fontSize: os.dialBuffer ? (os.dialBuffer.length > 11 ? 14 : 18) : 12,
            lineHeight: 22,
            fontWeight: '900',
            textAlign: 'right',
            letterSpacing: os.dialBuffer ? 1.2 : 0.6,
            opacity: os.dialBuffer ? 1 : 0.45,
            fontVariant: ['tabular-nums'],
          }}
          numberOfLines={1}
        >
          {os.dialBuffer || '*#0000# / *#06#'}
        </Text>
      </View>

      {/* Classic Tactile T9 Dialpad Grid */}
      <View style={{ flex: 1, gap: 4 }}>
        {DIAL_KEYS.map((row, r) => (
          <View key={r} style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            {row.map((k, c) => {
              const sel = r === os.dialR && c === os.dialC;
              const isAction = k === 'CALL' || k === 'DEL' || k === 'CLR';
              const sub = T9_SUB[k];
              const ink = sel ? bg : fg;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    os.dialR = r;
                    os.dialC = c;
                    const s = os.executePhoneKey(k);
                    if (s) os.cb.onPlaySound?.(s);
                  }}
                  style={{
                    flex: 1,
                    borderWidth: sel || isAction ? 1.6 : 1,
                    borderColor: fg,
                    borderRadius: 3,
                    backgroundColor: sel ? fg : 'transparent',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: monoFont,
                      fontSize: isAction ? 9.5 : 11,
                      lineHeight: 12,
                      fontWeight: '900',
                      color: ink,
                    }}
                  >
                    {k}
                  </Text>
                  {sub ? (
                    <Text
                      style={{
                        fontFamily: monoFont,
                        fontSize: 6.2,
                        lineHeight: 7.5,
                        fontWeight: '800',
                        color: ink,
                        opacity: 0.7,
                        letterSpacing: 0.4,
                      }}
                    >
                      {sub}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

export function renderContacts(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const contacts = os.getAllContacts();
  const totalRows = contacts.length + 1; // +1 for "+ ADD NEW CONTACT" row at index contacts.length
  const safeIdx = Math.max(0, Math.min(os.contactIdx, totalRows - 1));
  const isAddRow = safeIdx === contacts.length;
  const selected = !isAddRow ? contacts[safeIdx] : null;
  const monoFont = Platform.OS === 'ios' ? 'Courier' : 'monospace';

  // STYLE: Nokia 3310 Single-Contact Phonebook Card
  if (os.menuStyle === 'nokia') {
    const prevIdx = (safeIdx + totalRows - 1) % totalRows;
    const nextIdx = (safeIdx + 1) % totalRows;
    const prevLabel = prevIdx < contacts.length ? contacts[prevIdx].name : '+NEW';
    const nextLabel = nextIdx < contacts.length ? contacts[nextIdx].name : '+NEW';

    return (
      <View style={[styles.listWrap, { justifyContent: 'space-between' }]}>
        <View style={styles.compHeader}>
          <Text style={[styles.subHeader, { color: fg, marginBottom: 0 }]}>
            {tOs('contactsTitle', { total: contacts.length }, L)}
          </Text>
          <View style={{ backgroundColor: fg, paddingHorizontal: 5, paddingVertical: 1 }}>
            <Text style={{ fontFamily: monoFont, fontSize: 8, fontWeight: '900', color: bg }}>
              {os.contactDeleteConfirm
                ? tOs('contactsConfirmDel', L)
                : `${String(safeIdx + 1).padStart(2, '0')}/${totalRows}`}
            </Text>
          </View>
        </View>

        <Text
          style={{ fontFamily: monoFont, fontSize: 7.5, fontWeight: '800', color: fg, opacity: 0.55, textAlign: 'center' }}
          numberOfLines={1}
        >
          ▲ {prevLabel}
        </Text>

        {/* Center Hero Nokia 3310 Contact Card */}
        <View
          style={{
            borderWidth: 2,
            borderColor: fg,
            borderRadius: 6,
            paddingHorizontal: 10,
            paddingVertical: 10,
            alignItems: 'center',
            gap: 4,
          }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              backgroundColor: fg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={selected ? 'person' : 'person-add'} size={20} color={bg} />
          </View>
          <Text
            style={{ fontFamily: monoFont, fontSize: 12, fontWeight: '900', color: fg, textAlign: 'center' }}
            numberOfLines={1}
          >
            {selected ? selected.name : tOs('contactsAddRow', L)}
          </Text>
          <Text style={{ fontFamily: monoFont, fontSize: 9.5, fontWeight: '800', color: fg }} numberOfLines={1}>
            {selected ? selected.number : tOs('contactsAddSub', L)}
          </Text>
          {selected && (
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>
              <View style={{ backgroundColor: fg, paddingHorizontal: 6, paddingVertical: 1.5 }}>
                <Text style={{ fontFamily: monoFont, fontSize: 7.5, fontWeight: '900', color: bg }}>
                  {tOs('contactsBtnCall', L)}
                </Text>
              </View>
              <View style={{ borderWidth: 1, borderColor: fg, paddingHorizontal: 6, paddingVertical: 1.5 }}>
                <Text style={{ fontFamily: monoFont, fontSize: 7.5, fontWeight: '900', color: fg }}>
                  {tOs('contactsBtnSms', L)}
                </Text>
              </View>
            </View>
          )}
        </View>

        <Text
          style={{ fontFamily: monoFont, fontSize: 7.5, fontWeight: '800', color: fg, opacity: 0.55, textAlign: 'center' }}
          numberOfLines={1}
        >
          ▼ {nextLabel}
        </Text>
      </View>
    );
  }

  const isCards = os.menuStyle === 'cards';
  const visibleCount = 5;
  const start = Math.max(0, Math.min(safeIdx - 2, Math.max(0, totalRows - visibleCount)));
  const windowIndices = Array.from(
    { length: Math.min(visibleCount, totalRows - start) },
    (_, i) => start + i
  );

  return (
    <View style={styles.listWrap}>
      <View style={[styles.compHeader, { marginBottom: 4 }]}>
        <Text style={[styles.subHeader, { color: fg, marginBottom: 0, fontSize: 10 }]}>
          {tOs('contactsTitle', { total: contacts.length }, L)} ({safeIdx + 1}/{totalRows})
        </Text>
        <Text style={[styles.listMeta, { color: fg, fontSize: 8.5 }]}>
          {os.contactDeleteConfirm ? tOs('contactsConfirmDel', L) : tOs('contactsNewBtn', L)}
        </Text>
      </View>

      {/* Contact Detail Card */}
      <View
        style={[
          styles.swBox,
          {
            borderColor: fg,
            width: '100%',
            alignItems: 'flex-start',
            paddingHorizontal: 8,
            paddingVertical: 5,
            marginBottom: 4,
            minHeight: 46,
            justifyContent: 'center',
          },
        ]}
      >
        {selected ? (
          <>
            <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[styles.listTxt, { color: fg, flex: 1, fontSize: 11.5 }]} numberOfLines={1}>
                {selected.name}
              </Text>
              <Text style={[styles.miniHint, { color: fg, marginTop: 0, fontSize: 8.5, opacity: 0.85 }]}>
                [{selected.isCustom ? tOs('contactsCustomTag', L) : selected.tag}]
              </Text>
            </View>
            <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
              <Text style={[styles.miniHint, { color: fg, marginTop: 0, fontSize: 10 }]}>
                {selected.number}
              </Text>
              <Text style={[styles.miniHint, { color: fg, marginTop: 0, fontSize: 8.5 }]}>
                {tOs('contactsBtnCall', L)} • {tOs('contactsBtnSms', L)}
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.listTxt, { color: fg, flex: 0, fontSize: 11 }]}>
              {tOs('contactsAddRow', L)}
            </Text>
            <Text style={[styles.miniHint, { color: fg, marginTop: 3, fontSize: 8.5, opacity: 0.85 }]}>
              {tOs('contactsAddSub', L)}
            </Text>
          </>
        )}
      </View>

      {/* Scrollable Phonebook Index */}
      <View style={{ flex: 1, justifyContent: 'flex-start', gap: 3 }}>
        {windowIndices.map((absIdx) => {
          const sel = absIdx === safeIdx;
          const c = absIdx < contacts.length ? contacts[absIdx] : null;
          return (
            <Pressable
              key={c ? c.id : '__add_contact__'}
              onPress={() => {
                if (os.contactIdx !== absIdx) {
                  os.contactIdx = absIdx;
                  os.contactDeleteConfirm = false;
                  os.cb.onPlaySound?.('hit');
                } else {
                  os.triggerPressA();
                }
              }}
              style={[
                styles.listRow,
                {
                  flex: 1,
                  backgroundColor: sel ? fg : 'transparent',
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  marginBottom: 0,
                  borderWidth: sel ? 1.5 : 1,
                  borderColor: fg,
                  borderRadius: isCards ? 4 : 0,
                },
              ]}
            >
              <Text style={[styles.listTxt, { color: sel ? bg : fg, fontSize: 10.2, lineHeight: 13 }]} numberOfLines={1}>
                {sel ? '▶ ' : '  '}
                {c ? c.name : tOs('contactsAddRow', L)}
              </Text>
              <Text style={[styles.listMeta, { color: sel ? bg : fg, fontSize: 8.5 }]}>
                {c ? (c.isCustom ? tOs('contactsCustomTag', L) : c.tag) : '+NEW'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function renderSms(os: RetroDeckOS, fg: string, bg: string) {
  if (os.smsMode === 'compose') {
    const isArtTab = os.smsStudioTab === 'art';
    const scene = REAL_POSTCARDS[os.smsArtIdx] || REAL_POSTCARDS[0];
    const stamp = POSTCARD_STAMPS[os.smsStampIdx] || POSTCARD_STAMPS[0];
    const totalStamps = POSTCARD_STAMPS.length;
    const stripOffsets = [-3, -2, -1, 0, 1, 2, 3];

    return (
      <View style={styles.listWrap}>
        <View style={styles.compHeader}>
          <Text style={[styles.compTitle, { color: fg }]} numberOfLines={1}>
            {tOs(isArtTab ? 'smsSceneHdr' : 'smsIconHdr', os.lang)}
          </Text>
          <Text style={[styles.compBpm, { color: fg }]}>
            {isArtTab
              ? `${os.smsArtIdx + 1}/${REAL_POSTCARDS.length} [${scene.title}]`
              : `${os.smsStampIdx + 1}/${totalStamps} [${stamp.label}]`}
          </Text>
        </View>

        {/* Real Full-Width Postcard Visual with Stamp & Postmark */}
        <View
          style={{
            width: '100%',
            height: isArtTab ? 78 : 56,
            borderWidth: 1.5,
            borderColor: fg,
            marginBottom: 3,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Image
            source={scene.image}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
          <View
            style={{
              position: 'absolute',
              bottom: 3,
              left: 4,
              backgroundColor: '#000000AA',
              paddingHorizontal: 5,
              paddingVertical: 1.5,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 7.5, fontWeight: '900', fontFamily: 'monospace' }}>
              {scene.title}
            </Text>
          </View>
        </View>

        {!isArtTab && (
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: fg,
              paddingVertical: 2,
              paddingHorizontal: 4,
              marginBottom: 3,
            }}
          >
            {stripOffsets.map((off) => {
              const idx = (os.smsStampIdx + off + totalStamps) % totalStamps;
              const item = POSTCARD_STAMPS[idx];
              const isCenter = off === 0;
              return (
                <View
                  key={`${off}-${item.icon}-${idx}`}
                  style={{
                    width: isCenter ? 26 : 18,
                    height: isCenter ? 22 : 18,
                    backgroundColor: isCenter ? fg : 'transparent',
                    borderWidth: isCenter ? 1 : 0,
                    borderColor: fg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: isCenter ? 1 : 0.7,
                  }}
                >
                  <Ionicons
                    name={item.icon}
                    size={isCenter ? 14 : 11}
                    color={isCenter ? bg : fg}
                  />
                </View>
              );
            })}
          </View>
        )}

        {/* Message Preview Box */}
        <View
          style={[
            styles.swBox,
            {
              borderColor: fg,
              width: '100%',
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingHorizontal: 6,
              paddingVertical: 2,
            },
          ]}
        >
          <Ionicons name={stamp.icon} size={13} color={fg} />
          <Text style={[styles.smsBodyTxt, { color: fg, fontSize: 8.5, flex: 1, textAlign: 'left' }]} numberOfLines={2}>
            {os.smsDraftText || tOs('smsDraftPrompt', os.lang)}
          </Text>
        </View>

        <Text style={[styles.miniHint, { color: fg, textAlign: 'center', marginTop: 2 }]} numberOfLines={1}>
          {tOs('smsStudioHint', { nextTab: tOs(isArtTab ? 'smsStudioNextIcons' : 'smsStudioNextScene', os.lang) }, os.lang)}
        </Text>
      </View>
    );
  }

  if (os.smsList.length === 0) {
    return (
      <View style={[styles.listWrap, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[styles.subHeader, { color: fg }]}>{tOs('inboxEmpty', os.lang)}</Text>
        <Text style={[styles.miniHint, { color: fg, marginTop: 6 }]}>
          {tOs('smsCreatePostcardHint', os.lang)}
        </Text>
      </View>
    );
  }
  const msg = os.smsList[os.smsIdx] || os.smsList[0];
  const bannerSpans = PIC_BANNERS[msg.artKey] || PIC_BANNERS.COFFEE;
  const realCard = msg.postcardId
    ? REAL_POSTCARDS.find((p) => p.id === msg.postcardId) || REAL_POSTCARDS[0]
    : null;

  return (
    <View style={[styles.listWrap, { gap: 4 }]}>
      {/* Inverted SMS Header Bar */}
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
          <Ionicons name="mail" size={11} color={bg} />
          <Text
            style={{
              fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
              fontSize: 9.5,
              fontWeight: '900',
              color: bg,
              flex: 1,
            }}
            numberOfLines={1}
          >
            {os.smsIdx + 1}/{os.smsList.length} • {msg.sender}
          </Text>
        </View>
        <Text
          style={{
            fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
            fontSize: 8.2,
            fontWeight: '900',
            color: bg,
          }}
        >
          {os.smsDeleteConfirm ? `[${tOs('confirmDel', os.lang)}]` : `[${msg.title}]`}
        </Text>
      </View>

      {realCard ? (
        <View style={{ flex: 1, justifyContent: 'space-between', gap: 4 }}>
          {/* Full-Size Illustrated Postcard */}
          <View
            style={{
              width: '100%',
              height: 82,
              borderWidth: 1.5,
              borderColor: fg,
              borderRadius: 3,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Image
              source={realCard.image}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
            <View
              style={{
                position: 'absolute',
                bottom: 3,
                left: 4,
                backgroundColor: '#000000BB',
                paddingHorizontal: 6,
                paddingVertical: 1.5,
                borderRadius: 2,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 8, fontWeight: '900', fontFamily: 'monospace' }}>
                {realCard.title}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.swBox,
              { borderColor: fg, borderRadius: 3, width: '100%', paddingVertical: 4, paddingHorizontal: 8, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
            ]}
          >
            {msg.stampIcon && <Ionicons name={msg.stampIcon} size={15} color={fg} />}
            <Text style={[styles.smsBodyTxt, { color: fg, fontSize: 10, lineHeight: 13, flex: 1, textAlign: msg.stampIcon ? 'left' : 'center' }]} numberOfLines={2}>
              {msg.text}
            </Text>
          </View>
        </View>
      ) : msg.isLivePersona ? (
        /* Autonomous Simulated SMS Bubble with Timestamp, Mood & Clear Simulation Badge */
        <View
          style={[
            styles.compStaff,
            {
              borderColor: fg,
              borderRadius: 3,
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              paddingHorizontal: 10,
              paddingVertical: 7,
              gap: 5,
            },
          ]}
        >
          <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: `${fg}33`, paddingBottom: 3 }}>
            <Text style={[styles.compTitle, { color: fg, fontSize: 9.5 }]} numberOfLines={1}>
              {tOs('from', os.lang)}: {msg.sender}
            </Text>
            <Text style={[styles.listMeta, { color: fg, fontSize: 8.5, opacity: 0.85 }]}>
              {msg.mood ? `${msg.mood} • ` : ''}{msg.timestamp || os.formatClock()}
            </Text>
          </View>
          <Text style={[styles.smsBodyTxt, { color: fg, textAlign: 'left', fontSize: 11.5, lineHeight: 15, flex: 1 }]} numberOfLines={4}>
            {msg.text}
          </Text>
          <Text style={[styles.miniHint, { color: fg, fontSize: 7.8, opacity: 0.7, width: '100%', textAlign: 'right', marginTop: 0 }]} numberOfLines={1}>
            {tOs('smsSimDisclaimer', os.lang)}
          </Text>
        </View>
      ) : (
        /* Classic Nokia 3310 Picture Message Card */
        <View
          style={[
            styles.compStaff,
            {
              borderColor: fg,
              borderRadius: 3,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 10,
              gap: 8,
            },
          ]}
        >
          {msg.stampIcon ? (
            <View
              style={[
                styles.picBannerBox,
                {
                  borderColor: fg,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                },
              ]}
            >
              <Ionicons name={msg.stampIcon} size={18} color={fg} />
              {msg.stampLabel ? (
                <Text style={[styles.compBpm, { color: fg, fontSize: 9.5 }]}>
                  {msg.stampLabel}
                </Text>
              ) : null}
            </View>
          ) : (
            <View style={[styles.picBannerBox, { borderColor: fg }]}>
              {bannerSpans.map((s) => (
                <View
                  key={s.key}
                  style={{
                    position: 'absolute',
                    left: s.x,
                    top: s.y,
                    width: s.w,
                    height: s.h,
                    backgroundColor: fg,
                  }}
                />
              ))}
            </View>
          )}

          <Text style={[styles.smsBodyTxt, { color: fg, fontSize: 11, lineHeight: 14.5 }]} numberOfLines={3}>
            {msg.text}
          </Text>
        </View>
      )}

      <View style={{ borderTopWidth: 1, borderTopColor: `${fg}55`, paddingTop: 3 }}>
        <Text style={[styles.miniHint, { color: fg, fontSize: 8.5, fontWeight: '900', textAlign: 'center', marginTop: 0 }]} numberOfLines={1}>
          {os.smsBannerTimer > 0
            ? os.smsBanner
            : os.smsDeleteConfirm
            ? tOs('smsConfirmDown', os.lang)
            : msg.isLivePersona
            ? tOs('smsActionLive', os.lang)
            : tOs('smsActionPic', os.lang)}
        </Text>
      </View>
    </View>
  );
}

export function renderProfiles(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const activeRing = os.songs[os.ringtoneIdx] || os.songs[0];
  const activeSms = NOKIA_SMS_TONES[os.smsToneIdx] || NOKIA_SMS_TONES[0];
  const activeKeyStyle =
    KEYPAD_SOUND_STYLES.find((s) => s.id === RetroAudioEngine.getKeySoundStyle()) ||
    KEYPAD_SOUND_STYLES[0];
  const volPct = Math.round(RetroAudioEngine.getVolume() * 100);
  const bars = Math.round(volPct / 10);
  const volBar = '█'.repeat(bars) + '░'.repeat(10 - bars);

  const rows = [
    `${tOs('profProfile', L)}: < ${NOKIA_PROFILES[os.profileIdx]} >`,
    `${tOs('profVolume', L)}: < [${volBar}] ${volPct}% >`,
    `${tOs('profRingtone', L)}: < ${activeRing.title.trim()} >`,
    `${tOs('profSmsTone', L)}: < ${activeSms.title} >`,
    `${tOs('profKeySfx', L)}: < ${activeKeyStyle.name} >`,
    `${tOs('profOperator', L)}: < ${NOKIA_OPERATORS[os.operatorIdx]} >`,
    `${tOs('profKeyLock', L)}`,
    `${tOs('profTorch', L)}: ${os.torchInvert ? tOs('on', L) : tOs('off', L)}`,
  ];
  const PAGE_SIZE = 5;
  const maxStart = Math.max(0, rows.length - PAGE_SIZE);
  const startIdx = Math.max(0, Math.min(os.profRow - Math.floor(PAGE_SIZE / 2), maxStart));
  const visibleRows = rows.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <View style={styles.listWrap}>
      <View style={[styles.compHeader, { marginBottom: 4 }]}>
        <Text style={[styles.subHeader, { color: fg, marginBottom: 0, fontSize: 10 }]}>
          {tOs('profHeader', L)}
        </Text>
        <Text style={[styles.listMeta, { color: fg, fontSize: 8.5 }]}>
          {os.profRow + 1}/{rows.length}
        </Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-start', gap: 3 }}>
        {visibleRows.map((label, i) => {
          const actualIdx = startIdx + i;
          const sel = actualIdx === os.profRow;
          return (
            <Pressable
              key={actualIdx}
              onPress={() => {
                if (os.profRow !== actualIdx) {
                  os.profRow = actualIdx;
                  os.cb.onPlaySound?.('hit');
                } else {
                  os.triggerPressA();
                }
              }}
              style={[
                styles.setupRow,
                {
                  flex: 1,
                  justifyContent: 'center',
                  borderColor: fg,
                  borderWidth: sel ? 1.5 : 1,
                  backgroundColor: sel ? fg : 'transparent',
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  marginBottom: 0,
                },
              ]}
            >
              <Text style={[styles.setupTxt, { color: sel ? bg : fg, fontSize: 10, lineHeight: 13 }]} numberOfLines={1}>
                {sel ? '▶ ' : '  '}
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
