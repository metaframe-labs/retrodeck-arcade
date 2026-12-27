import type { ImageSourcePropType } from 'react-native';
import type { OsAppId } from '../os/retroOsData';

export const APP_ICONS: Record<string, ImageSourcePropType> = {
  arcade: require('../../assets/icons/arcade.png'),
  store: require('../../assets/icons/store.png'),
  phone: require('../../assets/icons/phone.png'),
  sms: require('../../assets/icons/sms.png'),
  contacts: require('../../assets/icons/contacts.png'),
  ai: require('../../assets/icons/ai.png'),
  radio: require('../../assets/icons/radio.png'),
  calc: require('../../assets/icons/calc.png'),
  clock: require('../../assets/icons/clock.png'),
  wallpapers: require('../../assets/icons/wallpapers.png'),
  profiles: require('../../assets/icons/profiles.png'),
  setup: require('../../assets/icons/setup.png'),
  j2me: require('../../assets/icons/j2me.png'),
  wap: require('../../assets/icons/wap.png'),
  synth: require('../../assets/icons/synth.png'),
  paint: require('../../assets/icons/paint.png'),
  weather: require('../../assets/icons/weather.png'),
  notes: require('../../assets/icons/notes.png'),
  term: require('../../assets/icons/term.png'),
  stats: require('../../assets/icons/stats.png'),
  format: require('../../assets/icons/format.png'),
  device: require('../../assets/icons/device.png'),
  game: require('../../assets/icons/game.png'),
  star: require('../../assets/icons/star.png'),
};

/** One icon per game; the id is the cartridge id. */
export const GAME_ICONS: Record<string, ImageSourcePropType> = {
  'blackjack-21': require('../../assets/icons/g-blackjack-21.png'),
  'bomberman-dx': require('../../assets/icons/g-bomberman-dx.png'),
  'brick-racing': require('../../assets/icons/g-brick-racing.png'),
  'checkers-dx': require('../../assets/icons/g-checkers-dx.png'),
  'connect-4': require('../../assets/icons/g-connect-4.png'),
  'crane-claw-dx': require('../../assets/icons/g-crane-claw-dx.png'),
  'cyber-breakout': require('../../assets/icons/g-cyber-breakout.png'),
  'dino-runner': require('../../assets/icons/g-dino-runner.png'),
  'heli-rescue': require('../../assets/icons/g-heli-rescue.png'),
  'match-3': require('../../assets/icons/g-match-3.png'),
  'minesweeper-dx': require('../../assets/icons/g-minesweeper-dx.png'),
  'piano-tiles': require('../../assets/icons/g-piano-tiles.png'),
  'pong-dx': require('../../assets/icons/g-pong-dx.png'),
  'puzzle-15': require('../../assets/icons/g-puzzle-15.png'),
  'rapid-roll': require('../../assets/icons/g-rapid-roll.png'),
  'retro-2048': require('../../assets/icons/g-retro-2048.png'),
  'simon-memory': require('../../assets/icons/g-simon-memory.png'),
  'snake-3310': require('../../assets/icons/g-snake-3310.png'),
  'space-impact': require('../../assets/icons/g-space-impact.png'),
  'space-invaders': require('../../assets/icons/g-space-invaders.png'),
  'sudoku-mini': require('../../assets/icons/g-sudoku-mini.png'),
  'tank-1990': require('../../assets/icons/g-tank-1990.png'),
  'tetris-brick': require('../../assets/icons/g-tetris-brick.png'),
  'tic-tac-toe': require('../../assets/icons/g-tic-tac-toe.png'),
  'tron-cycles': require('../../assets/icons/g-tron-cycles.png'),
};

const APP_NAMES: Record<string, [en: string, tr: string]> = {
  arcade: ['Games', 'Oyunlar'],
  store: ['Store', 'Mağaza'],
  phone: ['Phone', 'Telefon'],
  sms: ['Messages', 'Mesajlar'],
  contacts: ['Contacts', 'Rehber'],
  ai: ['Chat', 'Sohbet'],
  radio: ['Radio', 'Radyo'],
  calc: ['Calculator', 'Hesap'],
  clock: ['Clock', 'Saat'],
  wallpapers: ['Pictures', 'Resimler'],
  profiles: ['Profiles', 'Profiller'],
  setup: ['Settings', 'Ayarlar'],
  j2me: ['Java', 'Java'],
  wap: ['Internet', 'İnternet'],
  synth: ['Melody', 'Melodi'],
  paint: ['Paint', 'Çizim'],
  weather: ['Weather', 'Hava'],
  notes: ['Notes', 'Notlar'],
  term: ['Terminal', 'Terminal'],
  stats: ['Scores', 'Skorlar'],
  format: ['Format', 'Format'],
  device: ['Device', 'Cihaz'],
  programs: ['Programs', 'Programlar'],
  themes: ['Themes', 'Temalar'],
  pro: ['Pro', 'Pro'],
};
const ICON_OF: Record<string, string> = { programs: 'store', themes: 'paint', pro: 'star' };

export const appName = (id: string, tr: boolean) => APP_NAMES[id]?.[tr ? 1 : 0] ?? id;

export const appIcon = (id: OsAppId | string) => APP_ICONS[ICON_OF[id] ?? id] ?? APP_ICONS.game;
export const gameIcon = (id: string) => GAME_ICONS[id] ?? APP_ICONS.game;

/** "MATCH-3 DX" -> "Match-3 DX": short words such as DX or F1 stay as they are. */
export const titleCase = (title: string) =>
  title.replace(/[A-Z]{3,}|\bTO\b/g, (w) => (w === 'TO' ? 'to' : w === 'EMP' ? w : w === 'PAD' ? 'pad' : w[0] + w.slice(1).toLowerCase()));
