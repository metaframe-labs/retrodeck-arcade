import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, TextInput, View } from 'react-native';
import { GAME_TEMPLATES, GameTemplate } from '../arcade/compiler/templates';
import { compileCustomCartridge } from '../arcade/compiler/CartridgeCompiler';
import { ArcadeCartridgeDef } from '../arcade/types';
import { titleCase } from '../hardware/carts';
import { Chips, Field, HardwarePage } from '../hardware/HardwarePage';
import { faint, Txt } from '../hardware/lcd';
import { RetroPalette } from '../theme/palettes';
import { useTranslation } from '../i18n/retroI18n';

interface DevCartModalProps {
  visible: boolean;
  palette: RetroPalette;
  onClose: () => void;
  onLoadCustomCartridge: (cart: ArcadeCartridgeDef) => void;
}

export const DevCartModal: React.FC<DevCartModalProps> = ({ visible, palette, onClose, onLoadCustomCartridge }) => {
  const { tUi } = useTranslation();
  const lcd = { ink: palette.pixelOn, paper: palette.screenBg };
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(GAME_TEMPLATES[0].id);
  const [cartTitle, setCartTitle] = useState('Custom game');
  const [code, setCode] = useState(GAME_TEMPLATES[0].code);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [compiling, setCompiling] = useState(false);

  const handleSelectTemplate = (tmpl: GameTemplate) => {
    setSelectedTemplateId(tmpl.id);
    setCode(tmpl.code);
    setCartTitle(tmpl.name);
    setErrorMsg(null);
  };

  const handleBurnToCartridge = () => {
    setCompiling(true);
    setErrorMsg(null);

    // Let UI tick once before compiling
    setTimeout(() => {
      const result = compileCustomCartridge(code);

      if (!result.success || !result.game) {
        setErrorMsg(result.error || tUi('devErrDefault'));
        setCompiling(false);
        return;
      }

      // Build runnable cartridge definition
      const customCart: ArcadeCartridgeDef = {
        id: `dev-cart-${Date.now()}`,
        title: cartTitle.toUpperCase() || 'CUSTOM GAME',
        subtitle: 'Custom Retro Game Cartridge',
        genre: 'CUSTOM',
        year: '2026',
        defaultPalette: 'nokia',
        controlsHint: 'D-PAD / [A] / [B]: Custom game controls',
        gamepadLabels: {
          up: '▲',
          down: '▼',
          left: '◀',
          right: '▶',
          a: 'A',
          b: 'B',
          upLabel: '▲',
          downLabel: '▼',
          leftLabel: '◀',
          rightLabel: '▶',
          aLabel: 'A',
          bLabel: 'B',
        },
        createGame: () => {
          // Re-compile fresh instance on cartridge restart
          const freshResult = compileCustomCartridge(code);
          return freshResult.game || result.game!;
        },
      };

      setCompiling(false);
      onLoadCustomCartridge(customCart);
      onClose();
    }, 40);
  };

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <HardwarePage
        palette={palette}
        title={tUi('devTitle')}
        keys={[
          { label: tUi('vaultBack'), onPress: onClose },
          { label: compiling ? tUi('devPreparing') : tUi('devInsertPlay'), onPress: () => { if (!compiling) handleBurnToCartridge(); }, main: true },
        ]}
      >
        <View style={styles.top}>
          <Chips
            items={GAME_TEMPLATES.map((t) => ({ id: t.id, label: titleCase(t.name) }))}
            active={selectedTemplateId}
            onSelect={(id) => {
              const template = GAME_TEMPLATES.find((t) => t.id === id);
              if (template) handleSelectTemplate(template);
            }}
            {...lcd}
          />
          <Field value={cartTitle} onChangeText={setCartTitle} placeholder={tUi('devGameTitlePh')} accessibilityLabel={tUi('devGameTitleLbl')} autoCapitalize="words" {...lcd} />
        </View>
        <TextInput
          accessibilityLabel={tUi('devEditorTitle')}
          style={[styles.code, { color: lcd.ink, backgroundColor: faint(lcd, 0.07) }]}
          value={code}
          onChangeText={(txt) => {
            setCode(txt);
            setErrorMsg(null);
          }}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          textAlignVertical="top"
          selectionColor={lcd.ink}
        />
        {errorMsg ? (
          <View style={[styles.error, { backgroundColor: lcd.ink }]} accessibilityLiveRegion="polite">
            <Txt size={17} color={lcd.paper}>{tUi('devErrTitle')}</Txt>
            <Txt size={15} lines={4} color={lcd.paper}>{errorMsg}</Txt>
          </View>
        ) : null}
      </HardwarePage>
    </Modal>
  );
};

const styles = StyleSheet.create({
  top: { gap: 8, paddingBottom: 10 },
  code: { flex: 1, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: 13, lineHeight: 19, paddingHorizontal: 14, paddingVertical: 10 },
  error: { paddingHorizontal: 14, paddingVertical: 11, gap: 3 },
});
