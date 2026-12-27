import { appName } from '../../../hardware/carts';
import { getProviderMeta } from '../../../services/byokAiService';
import { pickLang } from '../../../i18n/retroI18n';
import { isWallpaperProLocked, REAL_POSTCARDS } from '../../retroOsData';
import { getStoreVisibleItems } from '../../engine/storeSimEngine';
import { isPaletteProLocked, PALETTE_ORDER } from '../../../theme/palettes';
import type { RetroDeckOS } from '../../RetroDeckOS';

const AS_IS = new Set(['VIP', 'SMS', 'AI', 'RD', 'OS', 'NYC', 'FM', 'IMEI', 'ROM', 'JAR', 'URL', 'API', 'XP', 'PSP', 'DX', 'GB', 'II', 'CRT', 'VFD', 'OLED', 'LCD', 'WM', 'VHS', 'BBS', 'UK', 'NES', 'SNES', 'DMG', 'XD', 'I']);
const BRANDS: Record<string, string> = { METAFRAME: 'MetaFrame', RETRODECK: 'RetroDeck', THINKPAD: 'ThinkPad', BLACKBERRY: 'BlackBerry', GITHUB: 'GitHub', NEOGEO: 'NeoGeo', WONDERSWAN: 'WonderSwan', TURBOEXPRESS: 'TurboExpress', MACOS: 'macOS', LABS: 'Labs', XBOX: 'Xbox', DOCOMO: 'docomo', SOFTBANK: 'SoftBank' };
/** Model names, only looked for in names so that ordinary words keep their small letters. */
const MODELS = new Set(['VMU', 'EL', 'IBM', 'GBA', 'SP', 'MSX', 'TI', 'CPC', 'BBC', 'SGI', 'DEC', 'VT', 'ST', 'SM', 'OP', 'TR', 'MPC', 'IN', 'EFIS', 'ATC', 'ET', 'SX', 'XT', 'SL', 'OS', 'X', 'PC']);
const TURKISH = /[ÇĞİÖŞÜ]/;
const lower = (s: string, turkish: boolean) => (turkish ? s.replace(/İ/g, 'i').replace(/I/g, 'ı') : s).toLowerCase();

function soften(text: string, everyWord: boolean): string {
  // Text that already has small letters was written as it should look.
  if (/[a-zçğıöşü]{2}/.test(text)) return text.trim();
  const turkish = TURKISH.test(text);
  const words = text.trim().replace(/[A-ZÇĞİÖŞÜÉ]+/g, (w, at: number, all: string) =>
    BRANDS[w] ?? (all[at - 1] === ':' || (AS_IS.has(w) || everyWord && !turkish && MODELS.has(w)) && !(turkish && w === 'I') ? w : everyWord ? w[0] + lower(w.slice(1), turkish) : lower(w, turkish))
  );
  if (everyWord) return words;
  return words.replace(/(^|[.!?]\s+)([a-zçğıöşü])/g, (_, gap: string, c: string) => gap + (c === 'i' && turkish ? 'İ' : c.toUpperCase()));
}
/** "NEED A BREAK? CALL ME" -> "Need a break? Call me". */
export const tidy = (text: string) => soften(text, false);
/** "TOKYO NIGHT" -> "Tokyo Night". */
export const tidyName = (text: string) => soften(text, true);
/** The messages and notes the console starts with are stored in English; these are their Turkish texts. */
const SAMPLES_TR: Record<string, string> = {
  "+358-COFFEE": "Kahve arası",
  "+358-SMILE": "Gülümse",
  "+358-SECRET": "Gizli plan",
  "+358-FRIEND": "Eski dost",
  "PIXEL-LOVE": "Piksel kalp",
  "SNAKE-KING": "Yılan kralı",
  "NEED A COFFEE BREAK? CALL ME BACK WHEN FREE :)": "Kahve molası verelim mi? Müsait olunca ara :)",
  "HAVING A GREAT DAY! HOPE YOU ARE SMILING TOO :D": "Harika bir gün! Umarım sen de gülümsüyorsundur :D",
  "TOO COOL FOR SMARTPHONES! SENT FROM MY RETRODECK B-)": "Akıllı telefon bana göre değil! RetroDeck'imden gönderildi B-)",
  "GOT A SECRET ARCADE PLAN FOR TONIGHT... CALL ME ;-)": "Bu akşam için gizli bir oyun planım var. Ara beni ;-)",
  "MY LOVE LASTS LONGER THAN MY BATTERY!": "Sevgim pilimden uzun dayanır!",
  "WHERE ARE YOU? NO SMS FOR 2 DAYS :(": "Neredesin? İki gündür mesaj yok :(",
  "MEOW! JUST CHILLING AT HOME, WHAT ARE U UP TO?": "Miyav! Evde keyif yapıyorum, sen ne yapıyorsun?",
  "EARTH ARCADE DEFENSES BREACHED! INSERT COIN!": "Dünyanın savunması aşıldı! Jeton at!",
  "YOU OWE ME A REMATCH AT THE ARCADE TONIGHT!": "Bana bir rövanş borcun var, bu akşam salonda!",
  "JUST COMPOSED A NEW 8-BIT BANGER ON MY RETRODECK!": "RetroDeck'imde yeni bir melodi yazdım!",
  "HAPPY BIRTHDAY! (THIS PICTURE SMS COST 2 CREDITS)": "Doğum günün kutlu olsun! (Bu mesaj 2 kontör tuttu)",
  "JUST SCORED 9999 ON SNAKE II! CAN YOU BEAT IT?": "Snake'te 9999 yaptım! Geçebilir misin?",
  "Dial *#7370# or *#0000# on the phone": "Telefonda *#7370# ya da *#0000# tuşla",
  "Terminal knows format c:, winxp and win98": "Terminal format c:, winxp ve win98 bilir",
  "Tap a picture to see it full screen": "Tam ekran görmek için resme dokun",
  "The menu style is in Settings": "Menü stili Ayarlar içinde",
};
const SAMPLES_EN: Record<string, string> = { '+358-COFFEE': 'Coffee break', '+358-SMILE': 'Good vibes', '+358-SECRET': 'Secret plan', '+358-FRIEND': 'Old friend' };
export const sample = (text: string, L: 'en' | 'tr') => (L === 'tr' ? SAMPLES_TR[text] : SAMPLES_EN[text]) ?? text;

/** Notices lose the bracket or envelope they used to start with. */
export const tidyNotice = (text: string) => tidy(text.replace(/^\s*(✉|\[[^\]]{1,8}\])\s*/g, '').replace(/^\s*\[[^\]]{1,8}\]\s*/, ''));

export function lcdTitle(os: RetroDeckOS): string {
  const L = os.lang;
  if (os.app === 'setup' && os.setupSubPage === 'menu_style') return pickLang(L, 'Menu style', 'Menü stili');
  if (os.app === 'setup' && os.setupSubPage === 'startup_sound') return pickLang(L, 'Start sound', 'Açılış sesi');
  if (os.app === 'synth' && os.synthMode === 'list') return pickLang(L, 'Melodies', 'Melodiler');
  if (os.app === 'sms' && os.smsMode === 'compose') return pickLang(L, 'Postcard', 'Kartpostal');
  return appName(os.app, L === 'tr');
}

type Keys = [key: string, label: string][];

/** What the keys below the glass do now. Arrows are written < > ^ v. */
export function lcdKeys(os: RetroDeckOS): Keys {
  const t = (en: string, tr: string) => pickLang(os.lang, en, tr);
  const back: Keys[number] = ['B', t('Menu', 'Menü')];
  const sure = t('Sure?', 'Emin misin?');
  switch (os.app) {
    case 'store': {
      const removing = os.storeTab === 'installed';
      const chosen = getStoreVisibleItems(os)[os.storeIdx];
      if (chosen && os.storeDownload?.appId === chosen.id) return [['A', t('Cancel', 'İptal')], back];
      return [['A', removing ? (os.storeRemoveConfirm ? sure : t('Remove', 'Kaldır')) : t('Get, open', 'Yükle, aç')], ['<>', t('Tab', 'Sekme')], back];
    }
    case 'radio':
      return [['A', t('Play', 'Çal')], ['<>', t('Station', 'Kanal')], ['^v', t('Volume', 'Ses')]];
    case 'ai':
      return os.aiTab === 'chat'
        ? [['A', t('Write', 'Yaz')], ['<', os.chatClearConfirm ? sure : t('Clear', 'Temizle')], ['>', t('Key', 'Anahtar')]]
        : [['A', t('Change', 'Değiştir')], ['<>', t('Provider', 'Sağlayıcı')], back];
    case 'wap':
      return [['A', t('Address', 'Adres')], ['<>', t('Sites', 'Siteler')], ['^v', t('Scroll', 'Kaydır')]];
    case 'sms':
      if (os.smsMode === 'compose') return [['A', t('Send', 'Gönder')], ['^', t('Text', 'Yazı')], ['v', os.smsStudioTab === 'art' ? t('Stamp', 'Pul') : t('Picture', 'Resim')]];
      if (os.smsList.length === 0) return [['^', t('Postcard', 'Kartpostal')], back];
      return [['A', t('Reply', 'Cevapla')], ['^', t('Card', 'Kart')], ['v', os.smsDeleteConfirm ? sure : t('Delete', 'Sil')]];
    case 'contacts': {
      const person = os.getAllContacts()[os.contactIdx];
      if (!person) return [['A', t('Add', 'Ekle')], back];
      const keys: Keys = [['A', t('Call', 'Ara')], ['>', t('Message', 'Mesaj')]];
      if (person.isCustom) keys.push(['<', os.contactDeleteConfirm ? sure : t('Delete', 'Sil')]);
      else keys.push(back);
      return keys;
    }
    case 'phone':
      if (os.callState === 'ringing') return [['A', t('Answer', 'Cevapla')], ['B', t('Decline', 'Reddet')]];
      if (os.callState === 'warranty') return [['A', t('Next', 'Sonraki')], ['B', t('Close', 'Kapat')]];
      if (os.callState !== 'idle') return [['B', t('Hang up', 'Kapat')]];
      return [['A', t('Press', 'Bas')], back];
    case 'calc':
      return [['A', t('Press', 'Bas')], back];
    case 'clock':
      if (os.clockTab === 'clk') return [['A', t('Dial or digits', 'Kadran, rakam')], back];
      if (os.clockTab === 'sw') return [['A', t('Start, stop', 'Başlat, dur')], ['v', t('Lap', 'Tur')], ['^', t('Zero', 'Sıfırla')]];
      return [['A', t('Start, stop', 'Başlat, dur')], ['^', '+15 sn'.replace('sn', t('s', 'sn'))], ['v', '−5 sn'.replace('sn', t('s', 'sn'))]];
    case 'synth':
      if (os.synthMode === 'pad') return [['A', t('Press', 'Bas')], back];
      return os.isCustomTune(os.synthListIdx)
        ? [['A', t('Open', 'Aç')], ['<', t('Name', 'Ad')], ['>', os.synthClearConfirm ? sure : t('Clear', 'Temizle')]]
        : [['A', t('Open', 'Aç')], ['B', t('Back', 'Geri')]];
    case 'paint':
      return [['A', os.paintOnBar ? t('Press', 'Bas') : t('Dot', 'Nokta')], back];
    case 'weather':
      return [['A', t('Search', 'Ara')], ['<>', t('City', 'Şehir')], ['^', t('Refresh', 'Yenile')]];
    case 'notes':
      return os.notes.length ? [['A', t('New', 'Yeni')], ['>', os.noteDeleteConfirm ? sure : t('Delete', 'Sil')], back] : [['A', t('New', 'Yeni')], back];
    case 'term':
      return [['A', os.termInput ? t('Run', 'Çalıştır') : t('Write', 'Yaz')], ['<>', t('Examples', 'Örnekler')], back];
    case 'setup':
      if (os.setupSubPage === 'menu_style') return [['A', t('Use', 'Kullan')], ['<>', t('Group', 'Grup')], ['B', t('Back', 'Geri')]];
      if (os.setupSubPage === 'startup_sound') return [['A', t('Use', 'Kullan')], ['B', t('Back', 'Geri')]];
      return [['A', t('Change', 'Değiştir')], back];
    case 'profiles':
      return [['<>', t('Change', 'Değiştir')], back];
    case 'wallpapers': {
      const photo = os.wallpaperIdx === REAL_POSTCARDS.length + 1;
      const id = photo ? 'custom' : os.wallpaperIdx === 0 ? 'none' : REAL_POSTCARDS[os.wallpaperIdx - 1]?.id ?? 'none';
      const act = photo && !os.wallpaperCustomUri ? t('Pick', 'Seç')
        : photo && os.wallpaperCustomDeleteConfirm ? t('Delete', 'Sil')
        : isWallpaperProLocked(id, os.cb.getIsPro?.() ?? false) ? 'Pro'
        : os.wallpaperViewMode === 'preview' && id !== 'none' && id === os.wallpaperId ? t('Full', 'Tam ekran')
        : t('Use', 'Kullan');
      return os.wallpaperViewMode === 'preview' ? [['A', act], ['<>', t('Picture', 'Resim')], ['^v', t('Tint', 'Ton')]] : [['A', act], back];
    }
    case 'themes': {
      const id = PALETTE_ORDER[os.themeIdx];
      const locked = isPaletteProLocked(id, os.cb.getIsPro?.() ?? false);
      if (locked && os.cb.getThemeTrial?.()?.id === id) return [['A', t('Keep for good', 'Ömür boyu aç')], back];
      return [['A', locked ? t('Try it on', 'Dene') : t('Use', 'Kullan')], ['<>', t('Skip five', 'Beş atla')], back];
    }
    case 'pro': {
      const buying = !(os.cb.getIsPro?.() ?? false) && os.proIdx < (os.cb.getProPackages?.().length ?? 1);
      const idle = !buying && os.proIdx < (os.cb.getProPackages?.().length ?? 1);
      const keys: Keys = idle ? [] : [['A', buying ? t('Buy', 'Satın al') : t('Choose', 'Seç')]];
      if (os.proShown) keys.push(['<>', t('Theme', 'Tema')]);
      else if (os.proGame && !(os.cb.getIsPro?.() ?? false)) keys.push(['<>', t('Game', 'Oyun')]);
      keys.push(os.proTheme ? ['B', t('Themes', 'Temalar')] : back);
      return keys;
    }
    case 'j2me':
      return [['A', os.j2meGames[os.j2meIdx] ? t('Play', 'Oyna') : t('Pick a file', 'Dosya seç')], back];
    case 'device':
      return [['^v', t('Scroll', 'Kaydır')], back];
    case 'stats':
      return os.getScoreEntries().length ? [['A', t('Play', 'Oyna')], back] : [back];
    case 'format':
      if (os.formatSim.phase === 'select') return [['A', t('Next', 'İleri')], ['<>', t('Homework', 'Ödevler')], back];
      if (os.formatSim.phase === 'confirm') return [['A', t('Erase', 'Sil')], ['B', t('Give up', 'Vazgeç')]];
      if (os.formatSim.phase === 'wiping' || os.formatSim.phase === 'installing') return [['A', t('Hit the case', 'Kasaya vur')], ['B', t('Leave', 'Çık')]];
      return [['A', t('Start Windows', "Windows'u başlat")]];
    default:
      return [['A', t('Open', 'Aç')], back];
  }
}

export const providerName = (os: RetroDeckOS) => tidyName(getProviderMeta(os.byokConfig.activeProvider).name);
