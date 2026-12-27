import React from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KEYPAD_SOUND_STYLES, RetroAudioEngine } from '../../../audio/RetroAudioEngine';
import { getProviderEndpoint, getProviderMeta, getProviderModel } from '../../../services/byokAiService';
import { APP_ICONS } from '../../../hardware/carts';
import { Btn, Empty, faint, List, Pad, Scroll, Tabs, Txt } from '../../../hardware/lcd';
import { pickLang } from '../../../i18n/retroI18n';
import { DIAL_KEYS, NOKIA_OPERATORS, NOKIA_PROFILES, NOKIA_SMS_TONES, POSTCARD_STAMPS, REAL_POSTCARDS } from '../../retroOsData';
import type { RetroDeckOS } from '../../RetroDeckOS';
import { providerName, sample, tidy, tidyName } from './lcdText';

const tabular = { fontVariant: ['tabular-nums' as const], letterSpacing: 0 };

// --- Messages ----------------------------------------------------------------------------------

export function renderSms(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;

  if (os.smsMode === 'compose') {
    const art = os.smsStudioTab === 'art';
    const scene = REAL_POSTCARDS[os.smsArtIdx] ?? REAL_POSTCARDS[0];
    const stamp = POSTCARD_STAMPS[os.smsStampIdx] ?? POSTCARD_STAMPS[0];
    const n = POSTCARD_STAMPS.length;
    return (
      <View style={{ flex: 1, gap: 8 }}>
        <View style={{ flex: 1, borderRadius: 8, overflow: 'hidden' }}>
          <Image source={scene.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          <View style={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
            <Ionicons name={stamp.icon} size={28} color={fg} />
          </View>
        </View>
        {art ? (
          <View style={{ height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt size={22} color={fg}>{tidyName(scene.title)}</Txt>
            <Txt size={16} color={fg} style={tabular}>{os.smsArtIdx + 1}/{REAL_POSTCARDS.length}</Txt>
          </View>
        ) : (
          <View style={{ height: 40, flexDirection: 'row', justifyContent: 'space-between' }}>
            {[-3, -2, -1, 0, 1, 2, 3].map((o) => {
              const on = o === 0;
              return (
                <View key={o} style={{ width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? fg : bg }}>
                  <Ionicons name={POSTCARD_STAMPS[(os.smsStampIdx + o + n) % n].icon} size={26} color={on ? bg : fg} />
                </View>
              );
            })}
          </View>
        )}
        <Pressable accessibilityRole="button" onPress={() => os.cb.onRequestKeyboard?.(true)} style={{ minHeight: 44, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: faint(lcd, 0.14) }}>
          <Txt size={18} lines={2} color={fg}>{os.smsDraftText || pickLang(L, 'Write your text', 'Yazını yaz')}</Txt>
        </Pressable>
      </View>
    );
  }

  const msg = os.smsList[os.smsIdx] ?? os.smsList[0];
  if (!msg) return <Empty icon={APP_ICONS.sms} ink={fg} title={pickLang(L, 'No messages', 'Mesaj yok')} text={pickLang(L, 'Press up to send a postcard', 'Kartpostal için yukarı tuşu')} />;
  const card = msg.postcardId ? REAL_POSTCARDS.find((p) => p.id === msg.postcardId) : undefined;
  const meta = [msg.mood ? tidy(msg.mood) : null, msg.timestamp].filter(Boolean).join(', ');
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Txt size={28} fit color={fg} style={{ flex: 1 }}>{msg.sender === 'MY-POSTCARD' ? pickLang(L, 'My postcard', 'Kartpostalım') : tidyName(sample(msg.sender, L))}</Txt>
        <Txt size={17} color={fg} style={tabular}>{os.smsIdx + 1}/{os.smsList.length}</Txt>
      </View>
      {card ? (
        <View style={{ flex: 1.4, borderRadius: 8, overflow: 'hidden' }}>
          <Image source={card.image} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          {msg.stampIcon ? (
            <View style={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
              <Ionicons name={msg.stampIcon} size={28} color={fg} />
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={{ flex: 1, borderRadius: 10, padding: 12, backgroundColor: faint(lcd, 0.12) }}>
        <Scroll key={`${os.smsIdx}:${msg.text}`} progress={0}>
          <Txt size={card ? 19 : 23} lines={0} color={fg}>{tidy(sample(msg.text, L))}</Txt>
        </Scroll>
        {meta ? <Txt size={15} color={fg} style={{ marginTop: 6 }}>{meta}</Txt> : null}
      </View>
      {os.smsDeleteConfirm ? (
        <View style={{ height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: fg }}>
          <Txt size={17} color={bg}>{pickLang(L, 'Press down again to delete', 'Silmek için tekrar aşağı')}</Txt>
        </View>
      ) : msg.isLivePersona ? (
        <Txt size={14} color={fg}>{pickLang(L, 'Made-up message, not a real SMS', 'Sanal mesaj, gerçek SMS değil')}</Txt>
      ) : null}
    </View>
  );
}

// --- Profiles ----------------------------------------------------------------------------------

const PROFILE_TR: Record<string, string> = { GENERAL: 'Genel', SILENT: 'Sessiz', MEETING: 'Toplantı', OUTDOOR: 'Dışarıda' };
const TONES: [en: string, tr: string][] = [['Morse', 'Mors'], ['Two beeps', 'Çift bip'], ['Rising', 'Yükselen'], ['Coin', 'Jeton'], ['Chime', 'Çan']];
const KEY_SOUNDS: Record<string, [en: string, tr: string]> = {
  metaframe: ['MetaFrame', 'MetaFrame'], classic: ['Standard', 'Standart'], thock: ['Mechanical', 'Mekanik'], gameboy: ['Blip', 'Blip'], nokia: ['Pip', 'Pip'], bubble: ['Pop', 'Pop'], silent: ['Off', 'Kapalı'],
};
const OPERATORS: Record<string, string> = { 'AT&T': 'AT&T', 'T-MOBILE': 'T-Mobile', TRKCELL: 'Trkcell' };

export function renderProfiles(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const t = (en: string, tr: string) => pickLang(L, en, tr);
  const profile = NOKIA_PROFILES[os.profileIdx];
  const tone = TONES[os.smsToneIdx] ?? TONES[0];
  const style = KEYPAD_SOUND_STYLES.find((s) => s.id === RetroAudioEngine.getKeySoundStyle()) ?? KEYPAD_SOUND_STYLES[0];
  const operator = NOKIA_OPERATORS[os.operatorIdx];
  const sound = KEY_SOUNDS[style.id];
  return (
    <List
      rows={[
        { id: 'profile', label: t('Profile', 'Profil'), value: t(tidy(profile), PROFILE_TR[profile] ?? tidy(profile)) },
        { id: 'volume', label: t('Volume', 'Ses'), level: RetroAudioEngine.getVolume() },
        { id: 'ring', label: t('Ringtone', 'Zil sesi'), value: tidyName((os.songs[os.ringtoneIdx] ?? os.songs[0]).title) },
        { id: 'tone', label: t('Message tone', 'Mesaj sesi'), value: os.smsToneIdx < NOKIA_SMS_TONES.length ? t(...tone) : undefined },
        { id: 'keys', label: t('Key sound', 'Tuş sesi'), value: sound ? t(...sound) : tidy(style.name) },
        { id: 'operator', label: t('Operator', 'Operatör'), value: OPERATORS[operator] ?? tidyName(operator) },
        { id: 'lock', label: t('Lock the keys', 'Tuşları kilitle') },
        { id: 'torch', label: t('Reverse screen', 'Ters ekran'), on: os.torchInvert },
      ]}
      index={os.profRow}
      onSelect={(i) => {
        os.profRow = i;
        os.cb.onPlaySound?.('hit');
      }}
      onOpen={() => os.triggerPressA()}
      ink={fg}
      paper={bg}
    />
  );
}

// --- Internet ----------------------------------------------------------------------------------

export function renderWap(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const raw = (os.wapUrl || '').trim();
  const local = raw.startsWith('retro://');
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw || 'example.com'}`;
  const last = Math.max(0, os.wapLines.length - os.wapVisibleLines);
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ height: 40, borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 4, gap: 8, backgroundColor: faint(lcd, 0.14) }}>
        <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => os.cb.onRequestKeyboard?.(true)}>
          <Txt size={16} color={fg}>{os.wapLoading ? pickLang(os.lang, 'Connecting', 'Bağlanıyor') : raw.replace(/^(https?:\/\/(www\.)?|retro:\/\/)/i, '').replace(/\/$/, '')}</Txt>
        </Pressable>
        {local ? null : (
          <Btn
            label={pickLang(os.lang, 'Browser', 'Tarayıcı')}
            onPress={() => {
              Linking.openURL(url).catch(() => {});
              os.cb.onPlaySound?.('score');
            }}
            {...lcd}
          />
        )}
      </View>
      <Scroll progress={last ? os.wapScroll / last : 0} follow={raw}>
        {os.wapLines.map((line, i) => <Txt key={i} size={17} lines={0} color={fg} style={{ marginBottom: 3 }}>{tidy(line)}</Txt>)}
      </Scroll>
    </View>
  );
}

// --- Chat --------------------------------------------------------------------------------------

/** The console keeps the chat as wrapped lines; this puts the messages back together. */
function toMessages(lines: string[]): { who: string; text: string }[] {
  const out: { who: string; text: string }[] = [];
  for (const line of lines) {
    const m = line.match(/^(AI|YOU|OS|ERR)>\s?(.*)$/);
    if (m) out.push({ who: m[1], text: m[2] });
    else if (out.length) out[out.length - 1].text += ` ${line}`;
    else out.push({ who: 'AI', text: line });
  }
  return out;
}

export function renderAiApp(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const pid = os.byokConfig.activeProvider;
  const meta = getProviderMeta(pid);
  const key = os.byokConfig.keys[pid] ?? '';
  const last = Math.max(0, os.chatLines.length - 11);
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        items={[{ id: 'chat' as const, label: pickLang(L, 'Chat', 'Sohbet') }, { id: 'byok' as const, label: pickLang(L, 'Your key', 'Anahtarın') }]}
        active={os.aiTab}
        onSelect={(id) => {
          os.aiTab = id;
          os.cb.onPlaySound?.('hit');
        }}
        {...lcd}
      />
      {os.aiTab === 'chat' ? (
        <View style={{ flex: 1, gap: 8 }}>
          <Scroll progress={last ? os.chatScroll / last : 1} follow={os.chatLines.length}>
            {toMessages(os.chatLines).map((m, i) => {
              const mine = m.who === 'YOU';
              return (
                <View key={i} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 7, marginBottom: 6, backgroundColor: mine ? fg : faint(lcd, 0.14) }}>
                  <Txt size={17} lines={0} color={mine ? bg : fg}>{tidy(m.text)}</Txt>
                </View>
              );
            })}
          </Scroll>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              os.cb.onRequestKeyboard?.(true);
              os.cb.onPlaySound?.('hit');
            }}
            style={{ height: 40, borderRadius: 8, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: fg }}
          >
            <Txt size={17} color={bg}>{os.aiLoading ? pickLang(L, 'Thinking', 'Düşünüyor') : os.aiPrompt || pickLang(L, 'Ask something', 'Bir şey sor')}</Txt>
          </Pressable>
        </View>
      ) : (
        <List
          rows={[
            { id: 'provider', label: pickLang(L, 'Provider', 'Sağlayıcı'), value: providerName(os) },
            meta.requiresKey
              ? { id: 'key', label: pickLang(L, 'API key', 'API anahtarı'), value: !key ? pickLang(L, 'None', 'Yok') : key.length > 8 ? `${key.slice(0, 4)}…${key.slice(-3)}` : pickLang(L, 'Set', 'Var') }
              : { id: 'key', label: pickLang(L, 'Address', 'Adres'), value: getProviderEndpoint(pid, os.byokConfig).replace(/^https?:\/\//, '') },
            { id: 'model', label: 'Model', value: getProviderModel(pid, os.byokConfig) },
            { id: 'back', label: pickLang(L, 'Back to the chat', 'Sohbete dön') },
          ]}
          index={os.byokRow}
          onSelect={(i) => {
            os.byokRow = i;
            os.kbdTarget = i === 2 ? 'model' : 'key';
            os.cb.onPlaySound?.('hit');
          }}
          onOpen={() => os.triggerPressA()}
          {...lcd}
        />
      )}
    </View>
  );
}

// --- Phone -------------------------------------------------------------------------------------

export function renderPhone(os: RetroDeckOS, fg: string, bg: string) {
  const lcd = { ink: fg, paper: bg };
  const L = os.lang;
  const t = (en: string, tr: string) => pickLang(L, en, tr);
  const card = (small: string, big: string, under: string) => (
    <View style={{ flex: 1, justifyContent: 'center', gap: 6 }}>
      <Txt size={19} color={fg}>{small}</Txt>
      <Txt size={42} lines={2} fit color={fg}>{big}</Txt>
      <Txt size={19} lines={2} color={fg}>{under}</Txt>
    </View>
  );

  if (os.callState === 'warranty') {
    const up = Math.floor(os.uptime);
    const pages: [string, string, string][] = [
      [t('Serial number', 'Seri numarası'), '350993100101008', 'MetaFrame Labs'],
      [t('Made', 'Üretim'), '09.2000', t('First run', 'İlk seri')],
      [t('Bought', 'Satın alma'), '11.2026', t('First owner', 'İlk sahibi')],
      [t('Repaired', 'Onarım'), '0', t('Never needed it', 'Hiç gerekmedi')],
      [t('Time on', 'Açık kalma'), `${String(Math.floor(up / 60)).padStart(2, '0')}:${String(up % 60).padStart(2, '0')}`, t('Since the last start', 'Son açılıştan beri')],
    ];
    return card(...pages[os.warrantyPage]);
  }
  if (os.callState !== 'idle') {
    const state = os.callState === 'ringing' ? t('Incoming call', 'Gelen arama')
      : os.callState === 'connected' ? `${t('Calling', 'Aranıyor')} 0:${String(Math.floor(os.callTimer)).padStart(2, '0')}`
      : os.callTitle === 'CEVAP YOK' || os.callTitle === 'NO ANSWER' ? t('Call ended', 'Arama bitti')
      : t('Service', 'Servis');
    const title = os.callTitle === 'CEVAP YOK' ? 'Cevap yok' : os.callTitle.replace(/^CALLING /, '');
    const under = os.callSub.startsWith('LUTFEN') ? 'Lütfen daha sonra tekrar dene' : os.callSub === 'VOICE LINE ACTIVE' ? '' : tidy(os.callSub.replace('♪ ', ''));
    return card(state, tidyName(title), under);
  }

  const word: Record<string, string> = { CALL: t('Call', 'Ara'), RING: t('Ring', 'Zil'), CLR: t('Del', 'Sil'), LOCK: t('Lock', 'Kilit') };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: os.isNumericDeckActive ? 1 : 0, justifyContent: 'center', marginBottom: 8 }}>
        <Txt size={os.isNumericDeckActive ? 56 : 44} fit color={fg} style={[tabular, { textAlign: 'center' }]}>
          {os.dialBuffer || (os.isNumericDeckActive ? t('Dial a number', 'Numara tuşla') : ' ')}
        </Txt>
      </View>
      {os.isNumericDeckActive ? null : (
        <Pad
          rows={DIAL_KEYS.map((row) => row.map((k) => ({ id: k, label: word[k] ?? k, lit: k === 'CALL' })))}
          selected={DIAL_KEYS[os.dialR]?.[os.dialC]}
          onPress={(k, r, c) => {
            os.dialR = r;
            os.dialC = c;
            const s = os.executePhoneKey(k);
            if (s) os.cb.onPlaySound?.(s);
          }}
          {...lcd}
        />
      )}
    </View>
  );
}

// --- Contacts ----------------------------------------------------------------------------------

export function renderContacts(os: RetroDeckOS, fg: string, bg: string) {
  const L = os.lang;
  const contacts = os.getAllContacts();
  const index = Math.max(0, Math.min(os.contactIdx, contacts.length));
  const person = contacts[index];
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View>
        <Txt size={34} fit color={fg}>{person ? tidyName(person.name) : pickLang(L, 'New contact', 'Yeni kişi')}</Txt>
        <Txt size={20} color={fg} style={tabular}>{person ? person.number : pickLang(L, 'Name and number', 'Ad ve numara')}</Txt>
      </View>
      <List
        rows={[
          ...contacts.map((c) => ({ id: c.id, label: tidyName(c.name), value: c.isCustom ? undefined : tidy(c.tag) })),
          { id: '+', label: pickLang(L, 'Add a contact', 'Kişi ekle') },
        ]}
        index={index}
        onSelect={(i) => {
          os.contactIdx = i;
          os.contactDeleteConfirm = false;
          os.cb.onPlaySound?.('hit');
        }}
        onOpen={() => os.triggerPressA()}
        ink={fg}
        paper={bg}
      />
    </View>
  );
}
