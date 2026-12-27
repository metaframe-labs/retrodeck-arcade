import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArcadeGameInstance, ArcadeInput, ArcadeSound, ArcadeStats } from '../types';
import { RetroPalette } from '../../theme/palettes';
import { ARENA_H } from '../field';
import { RetroAudioEngine } from '../../audio/RetroAudioEngine';

const ARENA_W = 320;

const LANE_W = 58;
const BOARD_W = LANE_W * 4; // 232
const BOARD_L = Math.floor((ARENA_W - BOARD_W) / 2); // 44
const ROW_H = 50;
const KEY_LABELS = ['◀', '▲', '▼', '▶'];

// Classic recognizable piano melodies (exact Nokia Composer token format: [dur][note#?][1-3])
const PIANO_MELODIES: { title: string; notes: string[] }[] = [
  {
    title: 'FUR ELISE',
    notes: [
      '8e2', '8d#2', '8e2', '8d#2', '8e2', '8b1', '8d2', '8c2',
      '4a1', '8c1', '8e1', '8a1', '4b1', '8e1', '8g#1', '8b1',
      '4c2', '8e1', '8e2', '8d#2', '8e2', '8d#2', '8e2', '8b1',
      '8d2', '8c2', '4a1', '8c1', '8e1', '8a1', '4b1', '8e1',
      '8c2', '8b1', '4a1',
    ],
  },
  {
    title: 'ODE TO JOY',
    notes: [
      '8e2', '8e2', '8f2', '8g2', '8g2', '8f2', '8e2', '8d2',
      '8c2', '8c2', '8d2', '8e2', '8e2', '8d2', '4d2',
      '8e2', '8e2', '8f2', '8g2', '8g2', '8f2', '8e2', '8d2',
      '8c2', '8c2', '8d2', '8e2', '8d2', '8c2', '4c2',
    ],
  },
  {
    title: 'METAFRAME',
    notes: [
      '8a1', '8c#2', '8e2', '4f#2', '8e2', '4c#2', '8b1', '8c#2',
      '4e1', '8f#1', '8g#1', '4a1',
    ],
  },
];

function formatNoteLabel(token: string): string {
  return token.replace(/^\d+/, '').toUpperCase();
}

interface TileRow {
  id: number;
  blackLane: number; // 0..3
  y: number;
  tapped: boolean;
  tapFlash: number;
  noteToken: string;
  noteLabel: string;
}

export class PianoTilesGame implements ArcadeGameInstance {
  private rows: TileRow[] = [];
  private speed = 58;
  private tilesCleared = 0;
  private songIdx = 0;
  private noteCursor = 0;
  private lastLane = -1;
  private laneFlash = [0, 0, 0, 0];

  private score = 0;
  private highScore = 0;
  private gameOver = false;
  private isMenu = true;
  private nextId = 1;

  private lastLeft = false;
  private lastUp = false;
  private lastDown = false;
  private lastRight = false;
  private lastA = false;

  constructor(initialHighScore = 0) {
    this.highScore = initialHighScore;
    this.init();
  }

  public setHighScore(score: number): void {
    if (score > this.highScore) this.highScore = score;
  }

  public reset(): void {
    this.init();
  }

  private nextNoteToken(): string {
    const song = PIANO_MELODIES[this.songIdx % PIANO_MELODIES.length];
    const token = song.notes[this.noteCursor % song.notes.length];
    this.noteCursor++;
    if (this.noteCursor >= song.notes.length) {
      this.noteCursor = 0;
      this.songIdx = (this.songIdx + 1) % PIANO_MELODIES.length;
    }
    return token;
  }

  private pickLane(): number {
    // Avoid 3+ identical lanes in a row for a natural piano flow
    let lane = Math.floor(Math.random() * 4);
    if (lane === this.lastLane && Math.random() < 0.72) {
      lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
    }
    this.lastLane = lane;
    return lane;
  }

  public init(): void {
    this.rows = [];
    this.songIdx = 0;
    this.noteCursor = 0;
    this.lastLane = -1;
    this.laneFlash = [0, 0, 0, 0];

    for (let i = 0; i < 6; i++) {
      const token = this.nextNoteToken();
      this.rows.push({
        id: this.nextId++,
        blackLane: this.pickLane(),
        y: ARENA_H - 204 - i * ROW_H,
        tapped: false,
        tapFlash: 0,
        noteToken: token,
        noteLabel: formatNoteLabel(token),
      });
    }
    this.speed = 58;
    this.tilesCleared = 0;
    this.score = 0;
    this.gameOver = false;
    this.isMenu = true;
  }

  private pressLane(lane: number): ArcadeSound | null {
    this.laneFlash[lane] = 0.14;
    // Must tap the lowest untapped black tile!
    const untapped = this.rows.filter((r) => !r.tapped);
    if (untapped.length === 0) return null;
    untapped.sort((a, b) => b.y - a.y);
    const lowest = untapped[0];

    if (lowest.blackLane === lane) {
      lowest.tapped = true;
      lowest.tapFlash = 0.18;
      this.tilesCleared++;
      this.score += 25;
      if (this.score > this.highScore) this.highScore = this.score;
      // Play the actual piano melody note instead of a generic beep!
      RetroAudioEngine.playNokiaNote(lowest.noteToken, 210, true);
      return null;
    } else {
      // Tapped white tile -> Game Over!
      this.gameOver = true;
      return 'gameover';
    }
  }

  public update(input: ArcadeInput, dt: number): ArcadeSound | null {
    let sound: ArcadeSound | null = null;

    if (this.isMenu) {
      if (input.a && !this.lastA) {
        this.isMenu = false;
        RetroAudioEngine.playNokiaNote('8c2', 200, true);
      }
      this.updateInput(input);
      return sound;
    }

    if (this.gameOver) {
      if (input.a && !this.lastA) {
        this.init();
        this.isMenu = false;
        RetroAudioEngine.playNokiaNote('8c2', 200, true);
      }
      this.updateInput(input);
      return sound;
    }

    for (let i = 0; i < 4; i++) {
      if (this.laneFlash[i] > 0) this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt);
    }

    if (input.left && !this.lastLeft) sound = this.pressLane(0);
    else if (input.up && !this.lastUp) sound = this.pressLane(1);
    else if (input.down && !this.lastDown) sound = this.pressLane(2);
    else if (input.right && !this.lastRight) sound = this.pressLane(3);

    if (this.gameOver) {
      this.updateInput(input);
      return sound;
    }

    this.speed = Math.min(165, 58 + this.tilesCleared * 1.15);
    for (const r of this.rows) {
      r.y += this.speed * dt;
      if (r.tapFlash > 0) r.tapFlash = Math.max(0, r.tapFlash - dt);
    }

    // Spawn new top row seamlessly
    let minY = 999;
    for (const r of this.rows) if (r.y < minY) minY = r.y;
    if (minY > -ROW_H) {
      const token = this.nextNoteToken();
      this.rows.push({
        id: this.nextId++,
        blackLane: this.pickLane(),
        y: minY - ROW_H,
        tapped: false,
        tapFlash: 0,
        noteToken: token,
        noteLabel: formatNoteLabel(token),
      });
    }

    // Check missed bottom tile
    for (let i = this.rows.length - 1; i >= 0; i--) {
      const r = this.rows[i];
      if (!r.tapped && r.y >= ARENA_H - 22) {
        this.gameOver = true;
        this.updateInput(input);
        return 'gameover';
      }
      if (r.y > ARENA_H + 20) {
        this.rows.splice(i, 1);
      }
    }

    this.updateInput(input);
    return sound;
  }

  private updateInput(input: ArcadeInput): void {
    this.lastLeft = input.left;
    this.lastUp = input.up;
    this.lastDown = input.down;
    this.lastRight = input.right;
    this.lastA = input.a;
  }

  public getStats(): ArcadeStats {
    return {
      score: this.score,
      highScore: this.highScore,
      lives: 1,
      level: Math.floor(this.tilesCleared / 15) + 1,
      gameOver: this.gameOver,
      isMenu: this.isMenu,
      message: this.gameOver ? 'WRONG TILE!' : undefined,
      subMessage: this.gameOver
        ? 'PRESS [A] TO PLAY AGAIN'
        : `TILES: ${this.tilesCleared} • TAP ◀ ▲ ▼ ▶ FOR BLACK TILES`,
    };
  }

  public renderEntities(palette: RetroPalette): React.ReactNode {
    const isLight = !!palette.isLightLcd;
    const pixelColor = palette.pixelOn;
    const bg = isLight ? palette.screenBg : '#000';

    // Identify lowest untapped tile to highlight as the active target
    let targetId = -1;
    let maxY = -9999;
    for (const r of this.rows) {
      if (!r.tapped && r.y > maxY) {
        maxY = r.y;
        targetId = r.id;
      }
    }

    const activeSong = PIANO_MELODIES[this.songIdx % PIANO_MELODIES.length];

    return (
      <View style={StyleSheet.absoluteFill}>
        {/* Left Side Telemetry */}
        <View style={{ position: 'absolute', left: 3, top: 14, width: BOARD_L - 6, alignItems: 'center', gap: 10 }}>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.85 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 6, fontWeight: '900', color: pixelColor }}>TILES</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 10, fontWeight: '900', color: pixelColor }}>{this.tilesCleared}</Text>
          </View>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.72 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 5.5, fontWeight: '900', color: pixelColor }}>SPEED</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 8.5, fontWeight: '900', color: pixelColor }}>
              {Math.round(this.speed)}
            </Text>
          </View>
        </View>

        {/* Right Side Telemetry */}
        <View style={{ position: 'absolute', right: 3, top: 14, width: BOARD_L - 6, alignItems: 'center', gap: 10 }}>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.85 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 6, fontWeight: '900', color: pixelColor }}>SONG</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 6.5, fontWeight: '900', color: pixelColor, textAlign: 'center' }} numberOfLines={2}>
              {activeSong.title}
            </Text>
          </View>
        </View>

        {/* 4-Lane Concert Piano Board */}
        <View
          style={{
            position: 'absolute',
            left: BOARD_L,
            top: 0,
            bottom: 0,
            width: BOARD_W,
            borderLeftWidth: 2,
            borderRightWidth: 2,
            borderColor: pixelColor,
            overflow: 'hidden',
          }}
        >
          {/* Vertical Lane Dividers */}
          {[1, 2, 3].map((col) => (
            <View
              key={`div-${col}`}
              style={{
                position: 'absolute',
                left: col * LANE_W,
                top: 0,
                bottom: 26,
                width: 1,
                backgroundColor: pixelColor,
                opacity: 0.22,
              }}
            />
          ))}

          {/* Target Hit Line Guide */}
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 27,
              height: 1,
              backgroundColor: pixelColor,
              opacity: 0.35,
            }}
          />

          {/* Scrolling Piano Tiles */}
          {this.rows.map((r) => {
            const isTarget = r.id === targetId;
            return (
              <View
                key={r.id}
                style={{
                  position: 'absolute',
                  left: r.blackLane * LANE_W + 3,
                  top: r.y,
                  width: LANE_W - 6,
                  height: ROW_H - 4,
                  borderRadius: 3,
                  backgroundColor: r.tapped ? 'transparent' : pixelColor,
                  borderWidth: r.tapped ? 1.5 : 0,
                  borderColor: pixelColor,
                  opacity: r.tapped ? (r.tapFlash > 0 ? 0.55 : 0.15) : 1,
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 5,
                }}
              >
                {!r.tapped && (
                  <>
                    {/* Crisp Inner Piano Key Highlight */}
                    <View
                      style={{
                        width: '76%',
                        height: 2,
                        backgroundColor: bg,
                        opacity: isTarget ? 0.85 : 0.3,
                        borderRadius: 1,
                      }}
                    />
                    <Text style={{ fontFamily: 'monospace', fontSize: 15, lineHeight: 17, fontWeight: '900', color: bg }}>
                      {KEY_LABELS[r.blackLane]}
                    </Text>
                    <Text style={{ fontFamily: 'monospace', fontSize: 7.5, fontWeight: '900', color: bg, opacity: 0.85 }}>
                      {r.noteLabel}
                    </Text>
                  </>
                )}
              </View>
            );
          })}

          {/* Bottom Interactive Piano Keys Strip */}
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 26,
              flexDirection: 'row',
              backgroundColor: bg,
              borderTopWidth: 2,
              borderColor: pixelColor,
            }}
          >
            {KEY_LABELS.map((lbl, i) => {
              const pressed = this.laneFlash[i] > 0;
              return (
                <View
                  key={`kl-${i}`}
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: pressed ? pixelColor : bg,
                    borderRightWidth: i < 3 ? 1 : 0,
                    borderRightColor: pixelColor,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'monospace',
                      fontSize: 12,
                      fontWeight: '900',
                      color: pressed ? bg : pixelColor,
                    }}
                  >
                    {lbl}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {this.isMenu && (
          <View style={styles.menuOverlay}>
            <View style={[styles.menuCard, { backgroundColor: isLight ? palette.screenBg : '#111', borderColor: pixelColor }]}>
              <Text style={[styles.menuTitle, { color: pixelColor }]}>PIANO TILES DX</Text>
              <Text style={[styles.menuSub, { color: pixelColor }]}>REAL MELODIES • DON'T MISS!</Text>
              <Text style={[styles.menuPrompt, { color: pixelColor }]}>PRESS [A] TO PLAY</Text>
            </View>
          </View>
        )}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  menuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuCard: {
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 2,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  menuSub: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
    opacity: 0.8,
  },
  menuPrompt: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 8,
  },
});
