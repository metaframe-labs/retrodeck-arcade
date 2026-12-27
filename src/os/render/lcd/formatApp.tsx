import React from 'react';
import { View } from 'react-native';
import { faint, Level, List, Switch, Txt } from '../../../hardware/lcd';
import type { Lcd } from '../../../hardware/lcd';
import { pickLang } from '../../../i18n/retroI18n';
import { FORMAT_PRESET_IDS, getFormatPresets, getInstallCdKeySlice, getInstallDriverChecklist, getInstallEtaJoke, getWipeLogLines } from '../../engine/formatSimEngine';
import type { RetroDeckOS } from '../../RetroDeckOS';

const tabular = { fontVariant: ['tabular-nums' as const], letterSpacing: 0 };
const SECTORS = 60;
const BAD = Math.round(SECTORS * 0.68);

/** The disk as blocks: erased ones go out, the bad one blinks until the case is hit. */
function Disk({ share, stuck, blink, ink, paper }: Lcd & { share: number; stuck: boolean; blink: boolean }) {
  const done = Math.floor(share * SECTORS);
  return (
    <View style={{ gap: 4 }}>
      {[0, 1, 2, 3].map((r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: SECTORS / 4 }, (_, c) => {
            const i = r * (SECTORS / 4) + c;
            const full = i === BAD && stuck ? blink : i >= done;
            return <View key={c} style={{ flex: 1, height: 15, borderRadius: 3, backgroundColor: full ? ink : faint({ ink, paper }, 0.16) }} />;
          })}
        </View>
      ))}
    </View>
  );
}

export function renderFormat(os: RetroDeckOS, fg: string, bg: string): React.ReactNode {
  const lcd = { ink: fg, paper: bg };
  const st = os.formatSim;
  const L = os.lang;
  const t = (en: string, tr: string) => pickLang(L, en, tr);
  const presets = getFormatPresets(L);
  const preset = presets[st.presetIdx] ?? presets[0];
  const shake = st.shakeTimer > 0 ? [{ translateX: Math.round(Math.sin(os.uptime * 75) * 4) }, { translateY: Math.round(Math.cos(os.uptime * 60) * 2) }] : [];
  const homework = st.backupHomework ? t('Homework folder is safe', 'Ödevler klasörü güvende') : t('Homework folder goes too', 'Ödevler klasörü de gidecek');
  const alarm = (text: string) => (
    <View style={{ minHeight: 40, borderRadius: 8, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: fg }}>
      <Txt size={17} lines={2} color={bg}>{text}</Txt>
    </View>
  );

  if (st.phase === 'select') {
    return (
      <View style={{ flex: 1, transform: shake }}>
        <Txt size={26} fit color={fg}>{t('Reinstall an old PC', 'Eski bir bilgisayarı kur')}</Txt>
        <Txt size={15} lines={2} color={fg} style={{ marginBottom: 8 }}>{t('Only a game: nothing real is erased', 'Sadece oyun, gerçekte hiçbir şey silinmez')}</Txt>
        <List
          rows={presets.map((p) => ({ id: p.id, label: p.title, value: p.badge }))}
          index={st.presetIdx}
          onSelect={(i) => {
            st.presetIdx = i;
            os.cb.onPlaySound?.('hit');
          }}
          onOpen={() => os.triggerPressA()}
          {...lcd}
        />
        <Txt size={16} lines={2} color={fg}>{preset.subtitle}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 42 }}>
          <Txt size={19} color={fg}>{t('Keep the homework', 'Ödevleri sakla')}</Txt>
          <Switch on={st.backupHomework} {...lcd} />
        </View>
      </View>
    );
  }

  if (st.phase === 'confirm') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', gap: 10, transform: shake }}>
        <Txt size={48} fit color={fg}>{t('Erase C: ?', 'C: silinsin mi?')}</Txt>
        <Txt size={20} color={fg}>{preset.title}</Txt>
        <Txt size={20} color={fg}>{homework}</Txt>
        {FORMAT_PRESET_IDS[st.presetIdx] === 'nokia_7370' ? <Txt size={20} color={fg}>{t('Security code 12345', 'Güvenlik kodu 12345')}</Txt> : null}
        <Txt size={16} lines={2} color={fg}>{t('Only a game: nothing real is erased', 'Sadece oyun, gerçekte hiçbir şey silinmez')}</Txt>
      </View>
    );
  }

  if (st.phase === 'wiping') {
    const log = getWipeLogLines(st, L);
    return (
      <View style={{ flex: 1, justifyContent: 'space-between', transform: shake }}>
        <View>
          <Txt size={72} color={fg} style={tabular}>{Math.min(100, Math.floor(st.wipePct))}%</Txt>
          <Txt size={19} color={fg}>{t('Erasing C:', 'C: siliniyor')}</Txt>
        </View>
        <Disk share={st.wipePct / 100} stuck={st.stalledAtBadSector} blink={Math.floor(os.uptime * 4) % 2 === 0} {...lcd} />
        <Txt size={16} lines={2} color={fg} style={{ minHeight: 40 }}>{log[log.length - 1]}</Txt>
        {st.abortWarnTimer > 0 ? alarm(t('Do not unplug! B again to leave', 'Fişi çekme! Çıkmak için tekrar B'))
          : st.stalledAtBadSector ? alarm(t('Stuck on a bad sector. Hit the case with A!', "Bozuk sektörde takıldı. A'yla kasaya vur!"))
          : <Txt size={16} color={fg}>{t(`Hits on the case: ${st.smackCount}`, `Kasaya vuruş: ${st.smackCount}`)}</Txt>}
      </View>
    );
  }

  if (st.phase === 'installing') {
    const pct = Math.min(100, Math.floor(st.installPct));
    return (
      <View style={{ flex: 1, justifyContent: 'space-between', transform: shake }}>
        <View>
          <Txt size={52} fit color={fg} style={tabular}>{getInstallEtaJoke(pct, L)}</Txt>
          <Txt size={19} color={fg}>{t('left to install', 'sonra kurulum biter')}</Txt>
        </View>
        <Level value={pct / 100} steps={24} height={20} {...lcd} />
        <View style={{ gap: 5 }}>
          {getInstallDriverChecklist(pct, L, preset.winStyle).map((item) => (
            <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: fg, backgroundColor: item.done || (item.active && Math.floor(os.uptime * 3) % 2 === 0) ? fg : bg }} />
              <Txt size={16} color={fg} style={{ flex: 1 }}>{item.label}</Txt>
            </View>
          ))}
        </View>
        {st.abortWarnTimer > 0 ? alarm(t('Still installing! B again to leave', 'Kurulum sürüyor! Çıkmak için tekrar B'))
          : <Txt size={16} fit color={fg} style={tabular}>{getInstallCdKeySlice(pct) || ' '}</Txt>}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
      <Txt size={52} fit color={fg}>{t('All clean', 'Tertemiz')}</Txt>
      <Txt size={19} lines={2} color={fg}>{preset.winStyle === 'winxp' ? t('Windows XP is yours for 45 seconds', 'Windows XP 45 saniyeliğine senin') : t('Windows 98 is yours for 45 seconds', 'Windows 98 45 saniyeliğine senin')}</Txt>
      <Txt size={19} color={fg}>{st.backupHomework ? t('The homework survived', 'Ödevler kurtuldu') : t('The homework is gone', 'Ödevler uçtu')}</Txt>
      <Txt size={19} color={fg}>{t(`Screws left over: ${st.extraScrews}`, `Artan vida: ${st.extraScrews}`)}</Txt>
    </View>
  );
}
