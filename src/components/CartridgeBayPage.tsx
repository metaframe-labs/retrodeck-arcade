import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Image, ImageSourcePropType, ListRenderItem, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArcadeCartridgeDef } from '../arcade/types';
import { isCartridgeProLocked } from '../arcade/cartridges';
import { APP_ICONS, gameIcon, titleCase } from '../hardware/carts';
import { Chips, Field, HardwarePage, PageKey, Star } from '../hardware/HardwarePage';
import { Empty, Txt } from '../hardware/lcd';
import type { SavedJ2meGame } from '../os/retroOsData';
import { RetroPalette } from '../theme/palettes';
import { pickLang, useTranslation } from '../i18n/retroI18n';

const FAV_CARTS_STORAGE_KEY = '@retrodeck8_fav_carts_v1';
const ROW = 62;

interface CartridgeBayPageProps {
  cartridges: ArcadeCartridgeDef[];
  jarGames?: SavedJ2meGame[];
  activeCartridgeId: string;
  palette: RetroPalette;
  highScores?: Record<string, number>;
  isPro?: boolean;
  onSelectCartridge: (cartridge: ArcadeCartridgeDef) => void;
  onSelectJarGame?: (appPath: string) => void;
  onDeleteJarGame?: (appPath: string) => Promise<boolean>;
  onOpenDevCart?: () => void;
  onBack: () => void;
}

type FilterCategory = 'ALL' | 'JARS' | 'FAVS' | 'CLASSIC' | 'ARCADE';

interface RowProps {
  title: string;
  note: string;
  icon: ImageSourcePropType;
  /** The game's own picture, shown in its colours. */
  photo?: boolean;
  selected?: boolean;
  ink: string;
  paper: string;
  onPress: () => void;
  children?: React.ReactNode;
}

function Row({ title, note, icon, photo, selected, ink, paper, onPress, children }: RowProps) {
  const front = selected ? paper : ink;
  return (
    <View style={[styles.row, selected && { backgroundColor: ink }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${note}`} onPress={onPress} style={styles.open}>
        <Image source={icon} style={[styles.icon, photo ? null : { tintColor: front }]} resizeMode="contain" />
        <View style={styles.names}>
          <Txt size={19} color={front}>{title}</Txt>
          <Txt size={14} color={front}>{note}</Txt>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

interface GameRowProps {
  cart: ArcadeCartridgeDef;
  note: string;
  selected: boolean;
  fav: boolean;
  favLabel: string;
  ink: string;
  paper: string;
  onSelect: (cart: ArcadeCartridgeDef) => void;
  onToggleFav: (id: string) => void;
}

const GameRow = memo(function GameRow({ cart, note, selected, fav, favLabel, ink, paper, onSelect, onToggleFav }: GameRowProps) {
  return (
    <Row title={titleCase(cart.title)} note={note} icon={gameIcon(cart.id)} selected={selected} ink={ink} paper={paper} onPress={() => onSelect(cart)}>
      <Star on={fav} ink={selected ? paper : ink} label={favLabel} onPress={() => onToggleFav(cart.id)} />
    </Row>
  );
});

export const CartridgeBayPage: React.FC<CartridgeBayPageProps> = ({
  cartridges,
  jarGames: jarGamesProp = [],
  activeCartridgeId,
  palette,
  highScores = {},
  isPro = false,
  onSelectCartridge,
  onSelectJarGame,
  onDeleteJarGame,
  onOpenDevCart,
  onBack,
}) => {
  const { lang, tUi } = useTranslation();
  const ink = palette.pixelOn;
  const paper = palette.screenBg;
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [query, setQuery] = useState('');
  const [favIds, setFavIds] = useState<string[]>([]);
  const [removedJars, setRemovedJars] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(FAV_CARTS_STORAGE_KEY)
      .then((raw) => {
        const parsed = raw ? JSON.parse(raw) : null;
        if (Array.isArray(parsed)) setFavIds(parsed);
      })
      .catch(() => {});
  }, []);

  const favSet = useMemo(() => new Set(favIds), [favIds]);

  const toggleFav = useCallback((id: string) => {
    setFavIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      AsyncStorage.setItem(FAV_CARTS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const jars = useMemo(
    () => (onSelectJarGame ? jarGamesProp.filter((j) => !removedJars.includes(j.appPath)) : []),
    [jarGamesProp, removedJars, onSelectJarGame]
  );

  const confirmDeleteJar = (jar: SavedJ2meGame) => {
    if (!onDeleteJarGame) return;
    Alert.alert(
      pickLang(lang, 'Delete game', 'Oyunu sil'),
      pickLang(lang, `${jar.name} and its saved data will be removed.`, `${jar.name} ve kayıtları silinecek.`),
      [
        { text: pickLang(lang, 'Cancel', 'Vazgeç'), style: 'cancel' },
        {
          text: pickLang(lang, 'Delete', 'Sil'),
          style: 'destructive',
          onPress: async () => {
            if (await onDeleteJarGame(jar.appPath)) setRemovedJars((prev) => [...prev, jar.appPath]);
          },
        },
      ]
    );
  };

  const q = query.trim().toLowerCase();
  const games = useMemo(() => {
    if (filter === 'JARS') return [];
    return cartridges.filter((c) => {
      const classic = c.genre.includes('CLASSIC');
      if (filter === 'FAVS' && !favSet.has(c.id)) return false;
      if (filter === 'CLASSIC' && !classic) return false;
      if (filter === 'ARCADE' && classic) return false;
      return !q || [c.title, c.genre, c.subtitle, c.id].some((s) => s.toLowerCase().includes(q));
    });
  }, [cartridges, filter, favSet, q]);
  const shownJars = filter === 'ALL' || filter === 'JARS' ? jars.filter((j) => !q || j.name.toLowerCase().includes(q)) : [];

  const renderItem: ListRenderItem<ArcadeCartridgeDef> = ({ item }) => {
    const best = highScores[item.id] || 0;
    const note = item.id === activeCartridgeId ? tUi('vaultInserted')
      : isCartridgeProLocked(item.id, isPro) ? tUi('vaultProReq')
      : best > 0 ? tUi('vaultBest', { score: String(best) })
      : tUi('vaultNoScore');
    return (
      <GameRow
        cart={item}
        note={note}
        selected={item.id === activeCartridgeId}
        fav={favSet.has(item.id)}
        favLabel={tUi('favLabel')}
        ink={ink}
        paper={paper}
        onSelect={onSelectCartridge}
        onToggleFav={toggleFav}
      />
    );
  };

  const tabs: { id: FilterCategory; label: string }[] = [
    { id: 'ALL', label: tUi('themeAll') },
    { id: 'FAVS', label: tUi('themeFavs', { count: favIds.length }) },
    { id: 'CLASSIC', label: pickLang(lang, 'Classic', 'Klasik') },
    { id: 'ARCADE', label: pickLang(lang, 'Arcade', 'Atari salonu') },
  ];
  if (jars.length > 0) tabs.push({ id: 'JARS', label: 'Java' });

  const keys: PageKey[] = [{ label: tUi('vaultBack'), onPress: onBack }];
  if (onOpenDevCart) keys.push({ label: tUi('vaultStudioTitle'), onPress: onOpenDevCart, main: true });

  return (
    <HardwarePage palette={palette} title={tUi('vaultTitle')} note={String(cartridges.length + jars.length)} keys={keys}>
      <View style={styles.top}>
        <Field
          icon="search"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder={pickLang(lang, 'Search games', 'Oyun ara')}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          ink={ink}
          paper={paper}
        />
        <Chips items={tabs} active={filter} onSelect={setFilter} ink={ink} paper={paper} />
      </View>
      <FlatList
        data={games}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        initialNumToRender={12}
        windowSize={5}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          shownJars.length > 0 ? (
            <>
              {shownJars.map((jar) => (
                <Row
                  key={jar.appPath}
                  title={jar.name}
                  note={jar.hasSave ? pickLang(lang, 'Java, saved game', 'Java, kayıtlı oyun') : 'Java'}
                  icon={jar.iconUri ? { uri: jar.iconUri } : APP_ICONS.j2me ?? APP_ICONS.game}
                  photo={!!jar.iconUri}
                  ink={ink}
                  paper={paper}
                  onPress={() => onSelectJarGame?.(jar.appPath)}
                >
                  {onDeleteJarGame ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={pickLang(lang, 'Delete game', 'Oyunu sil')} hitSlop={6} onPress={() => confirmDeleteJar(jar)} style={styles.bin}>
                      <Ionicons name="trash" size={20} color={ink} />
                    </Pressable>
                  ) : null}
                </Row>
              ))}
            </>
          ) : undefined
        }
        ListEmptyComponent={
          shownJars.length > 0 ? undefined : (
            <View style={styles.empty}>
              {q ? (
                <Empty icon={APP_ICONS.game} title={pickLang(lang, 'Nothing found', 'Sonuç yok')} text={pickLang(lang, 'Try another word', 'Başka bir kelime dene')} ink={ink} />
              ) : (
                <Empty icon={APP_ICONS.game} title={tUi('vaultEmptyTitle')} text={tUi('vaultEmptySub')} ink={ink} />
              )}
            </View>
          )
        }
      />
    </HardwarePage>
  );
};

const styles = StyleSheet.create({
  top: { gap: 8, paddingBottom: 8 },
  list: { paddingHorizontal: 8, paddingBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', height: ROW, borderRadius: 11, paddingRight: 4 },
  open: { flex: 1, height: ROW, flexDirection: 'row', alignItems: 'center', gap: 13, paddingLeft: 10 },
  icon: { width: 34, height: 34 },
  names: { flex: 1 },
  bin: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  empty: { height: 280 },
});
