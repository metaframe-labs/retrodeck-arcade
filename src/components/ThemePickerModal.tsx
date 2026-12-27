import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, ListRenderItem, Modal, Pressable, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_ICONS } from '../hardware/carts';
import { getHardwareColors, mix } from '../hardware/colors';
import { Chips, HardwarePage, Star } from '../hardware/HardwarePage';
import { Empty, faint, Txt } from '../hardware/lcd';
import { tidyName } from '../os/render/lcd/lcdText';
import { PALETTE_ORDER, RETRO_PALETTES, RetroPalette, RetroPaletteId, RetroThemeCategory, isPaletteProLocked } from '../theme/palettes';
import { pickLang, useTranslation } from '../i18n/retroI18n';

const FAV_THEMES_STORAGE_KEY = '@retrodeck8_fav_themes_v1';

interface ThemePickerModalProps {
  visible: boolean;
  activePaletteId: RetroPaletteId;
  activePalette: RetroPalette;
  isPro?: boolean;
  onSelectPalette: (id: RetroPaletteId) => void;
  onCyclePalette: () => void;
  onClose: () => void;
}

type FilterTab = 'ALL' | 'FAVS' | RetroThemeCategory;

interface ThemeCardProps {
  theme: RetroPalette;
  selected: boolean;
  fav: boolean;
  note: string;
  favLabel: string;
  ink: string;
  paper: string;
  onSelect: (id: RetroPaletteId) => void;
  onToggleFav: (id: RetroPaletteId) => void;
}

/** The theme as a small console: its real shell, screen and key colours. */
const ThemeCard = memo(function ThemeCard({ theme, selected, fav, note, favLabel, ink, paper, onSelect, onToggleFav }: ThemeCardProps) {
  const c = getHardwareColors(theme);
  // Without the full-size key's hole and shadow a dark key would vanish into a dark shell.
  const key = c.lightBody ? c.key : theme.id === 'metaframe' ? c.key : mix('#FFFFFF', c.key, 0.2);
  const name = tidyName(theme.name);
  const front = selected ? paper : ink;
  return (
    <View style={[styles.card, { backgroundColor: selected ? ink : faint({ ink, paper }, 0.1) }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={note ? `${name}, ${note}` : name} accessibilityState={{ selected }} onPress={() => onSelect(theme.id)}>
        <View style={[styles.console, { backgroundColor: c.body }]}>
          <View style={styles.bezel}>
            <View style={[styles.screen, { backgroundColor: theme.screenBg }]}>
              <View style={[styles.lineLong, { backgroundColor: theme.pixelOn }]} />
              <View style={[styles.lineShort, { backgroundColor: theme.pixelOn }]} />
            </View>
          </View>
          <View style={styles.controls}>
            <View style={styles.pad}>
              <View style={[styles.padAcross, { backgroundColor: key }]} />
              <View style={[styles.padDown, { backgroundColor: key }]} />
            </View>
            <View style={styles.buttons}>
              <View style={[styles.button, { backgroundColor: key, marginTop: 9 }]} />
              <View style={[styles.button, { backgroundColor: c.main }]} />
            </View>
          </View>
        </View>
        <Txt size={17} fit color={front} style={styles.name}>{name}</Txt>
      </Pressable>
      <View style={styles.foot}>
        <Txt size={14} color={front}>{note}</Txt>
        <Star on={fav} ink={front} label={favLabel} onPress={() => onToggleFav(theme.id)} />
      </View>
    </View>
  );
});

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({ visible, activePaletteId, activePalette, isPro = false, onSelectPalette, onCyclePalette, onClose }) => {
  const { lang, tUi } = useTranslation();
  const ink = activePalette.pixelOn;
  const paper = activePalette.screenBg;
  const [category, setCategory] = useState<FilterTab>('ALL');
  const [favIds, setFavIds] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(FAV_THEMES_STORAGE_KEY)
      .then((raw) => {
        const parsed = raw ? JSON.parse(raw) : null;
        if (Array.isArray(parsed)) setFavIds(parsed);
      })
      .catch(() => {});
  }, []);

  const favSet = useMemo(() => new Set(favIds), [favIds]);

  const toggleFav = useCallback((id: RetroPaletteId) => {
    setFavIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      AsyncStorage.setItem(FAV_THEMES_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const items = useMemo(
    () => PALETTE_ORDER.map((id) => RETRO_PALETTES[id]).filter((p) => category === 'ALL' || (category === 'FAVS' ? favSet.has(p.id) : p.category === category)),
    [category, favSet]
  );

  const renderItem: ListRenderItem<RetroPalette> = ({ item }) => (
    <ThemeCard
      theme={item}
      selected={item.id === activePaletteId}
      fav={favSet.has(item.id)}
      note={item.id === activePaletteId ? tUi('themeActive') : isPaletteProLocked(item.id, isPro) ? tUi('themePro') : ''}
      favLabel={tUi('favLabel')}
      ink={ink}
      paper={paper}
      onSelect={onSelectPalette}
      onToggleFav={toggleFav}
    />
  );

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'ALL', label: tUi('themeAll') },
    { id: 'FAVS', label: tUi('themeFavs', { count: favIds.length }) },
    { id: 'HANDHELD', label: pickLang(lang, 'Handheld', 'El konsolu') },
    { id: 'CRT', label: pickLang(lang, 'Tube', 'Tüplü') },
    { id: 'NEON', label: 'Neon' },
    { id: 'STUDIO', label: pickLang(lang, 'Studio', 'Stüdyo') },
    { id: 'PAPER', label: pickLang(lang, 'Paper', 'Kâğıt') },
  ];

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <HardwarePage
        palette={activePalette}
        title={tUi('themeTitle')}
        note={String(PALETTE_ORDER.length)}
        keys={[{ label: tUi('themeNext'), onPress: onCyclePalette }, { label: tUi('themeDone'), onPress: onClose, main: true }]}
      >
        <View style={styles.top}>
          <Chips items={tabs} active={category} onSelect={setCategory} ink={ink} paper={paper} />
        </View>
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.pair}
          contentContainerStyle={styles.grid}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Empty icon={APP_ICONS.paint ?? APP_ICONS.game} title={tUi('vaultEmptyTitle')} text={pickLang(lang, 'Tap the star on a theme to keep it here.', 'Buraya eklemek için bir temanın yıldızına dokun.')} ink={ink} />
            </View>
          }
        />
      </HardwarePage>
    </Modal>
  );
};

const styles = StyleSheet.create({
  top: { paddingBottom: 10 },
  grid: { paddingHorizontal: 12, paddingBottom: 14, gap: 10 },
  pair: { gap: 10 },
  // Half the row at most, so a last theme standing alone keeps its size.
  card: { flex: 1, maxWidth: '48.5%', borderRadius: 14, padding: 10 },
  console: { alignSelf: 'center', width: 92, height: 132, borderRadius: 13, padding: 6, justifyContent: 'space-between', boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.3), inset 0 -3px 4px rgba(0,0,0,0.25), 0 3px 5px rgba(0,0,0,0.3)' },
  bezel: { height: 66, borderRadius: 8, padding: 3, backgroundColor: '#141414' },
  screen: { flex: 1, borderRadius: 5, padding: 8, gap: 5 },
  lineLong: { width: 38, height: 7, borderRadius: 2 },
  lineShort: { width: 22, height: 7, borderRadius: 2 },
  controls: { height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  pad: { width: 30, height: 30 },
  padAcross: { position: 'absolute', left: 0, right: 0, top: 10, height: 10, borderRadius: 2.5 },
  padDown: { position: 'absolute', top: 0, bottom: 0, left: 10, width: 10, borderRadius: 2.5 },
  buttons: { flexDirection: 'row', gap: 4 },
  button: { width: 16, height: 16, borderRadius: 8 },
  name: { marginTop: 9 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 34, marginRight: -8 },
  empty: { height: 280 },
});
