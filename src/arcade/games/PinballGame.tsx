import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArcadeGameInstance, ArcadeInput, ArcadeSound, ArcadeStats } from '../types';
import { RetroPalette } from '../../theme/palettes';

const ARENA_W = 320;
const ARENA_H = 240;
const TABLE_L = 58;
const TABLE_R = 262;

interface Bumper {
  x: number;
  y: number;
  r: number;
  pts: number;
  flash: number;
}

export class PinballGame implements ArcadeGameInstance {
  private bx = 160;
  private by = 120;
  private bvx = 90;
  private bvy = -120;
  private readonly br = 6;

  private leftUp = false;
  private rightUp = false;
  private bumpers: Bumper[] = [];

  private score = 0;
  private highScore = 0;
  private lives = 3;
  private gameOver = false;
  private isMenu = true;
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

  public init(): void {
    this.score = 0;
    this.lives = 3;
    this.gameOver = false;
    this.isMenu = true;
    this.bumpers = [
      { x: 120, y: 66, r: 15, pts: 100, flash: 0 },
      { x: 200, y: 66, r: 15, pts: 100, flash: 0 },
      { x: 160, y: 112, r: 17, pts: 150, flash: 0 },
      { x: 104, y: 136, r: 11, pts: 75, flash: 0 },
      { x: 216, y: 136, r: 11, pts: 75, flash: 0 },
    ];
    this.launchBall();
  }

  private launchBall(): void {
    this.bx = TABLE_R - 18;
    this.by = 175;
    this.bvx = -55 - Math.random() * 55;
    this.bvy = -245 - Math.random() * 40;
  }

  public update(input: ArcadeInput, dt: number): ArcadeSound | null {
    let sound: ArcadeSound | null = null;

    if (this.isMenu) {
      if (input.a && !this.lastA) {
        this.isMenu = false;
        sound = 'powerup';
      }
      this.lastA = input.a;
      return sound;
    }

    if (this.gameOver) {
      if (input.a && !this.lastA) {
        this.init();
        this.isMenu = false;
        sound = 'powerup';
      }
      this.lastA = input.a;
      return sound;
    }

    const prevLeft = this.leftUp;
    const prevRight = this.rightUp;
    this.leftUp = input.left || input.b;
    this.rightUp = input.right || input.a;

    // Gravity
    this.bvy += 310 * dt;
    this.bx += this.bvx * dt;
    this.by += this.bvy * dt;

    // Speed clamp
    const spd = Math.hypot(this.bvx, this.bvy);
    if (spd > 360) {
      this.bvx = (this.bvx / spd) * 360;
      this.bvy = (this.bvy / spd) * 360;
    }

    // Walls
    if (this.bx - this.br < TABLE_L) {
      this.bx = TABLE_L + this.br;
      this.bvx = Math.abs(this.bvx) * 0.88;
      sound = 'hit';
    } else if (this.bx + this.br > TABLE_R) {
      this.bx = TABLE_R - this.br;
      this.bvx = -Math.abs(this.bvx) * 0.88;
      sound = 'hit';
    }
    if (this.by - this.br < 10) {
      this.by = 10 + this.br;
      this.bvy = Math.abs(this.bvy) * 0.9;
      sound = 'hit';
    }

    // Bumpers
    for (const b of this.bumpers) {
      if (b.flash > 0) b.flash -= dt;
      const dx = this.bx - b.x;
      const dy = this.by - b.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < b.r + this.br) {
        const nx = dx / d;
        const ny = dy / d;
        this.bx = b.x + nx * (b.r + this.br + 1);
        this.by = b.y + ny * (b.r + this.br + 1);
        const kick = 235;
        this.bvx = nx * kick;
        this.bvy = ny * kick;
        b.flash = 0.16;
        this.score += b.pts;
        if (this.score > this.highScore) this.highScore = this.score;
        sound = 'score';
      }
    }

    // Left Flipper (TABLE_L+6 .. 148)
    if (this.bx >= TABLE_L + 4 && this.bx <= 150) {
      const t = Math.max(0, Math.min(1, (this.bx - (TABLE_L + 6)) / (148 - (TABLE_L + 6))));
      const flipY = this.leftUp ? 202 - t * 18 : 194 + t * 16;
      if (this.by + this.br >= flipY && this.by - this.br <= flipY + 14 && this.bvy >= -20) {
        this.by = flipY - this.br;
        if (this.leftUp) {
          const freshFlip = !prevLeft;
          const power = freshFlip ? 275 + t * 90 : 210 + t * 40;
          this.bvy = -power;
          this.bvx = (t - 0.35) * 240;
          sound = freshFlip ? 'powerup' : 'hit';
        } else {
          // Roll cleanly along the top of the resting sloped flipper toward center
          this.bvy = 18;
          this.bvx = Math.max(this.bvx + 180 * dt, 65);
        }
      }
    }

    // Right Flipper (172 .. TABLE_R-6)
    if (this.bx >= 170 && this.bx <= TABLE_R - 4) {
      const t = Math.max(0, Math.min(1, (TABLE_R - 6 - this.bx) / (TABLE_R - 6 - 172)));
      const flipY = this.rightUp ? 202 - t * 18 : 194 + t * 16;
      if (this.by + this.br >= flipY && this.by - this.br <= flipY + 14 && this.bvy >= -20) {
        this.by = flipY - this.br;
        if (this.rightUp) {
          const freshFlip = !prevRight;
          const power = freshFlip ? 275 + t * 90 : 210 + t * 40;
          this.bvy = -power;
          this.bvx = -(t - 0.35) * 240;
          sound = freshFlip ? 'powerup' : 'hit';
        } else {
          // Roll cleanly along the top of the resting sloped flipper toward center
          this.bvy = 18;
          this.bvx = Math.min(this.bvx - 180 * dt, -65);
        }
      }
    }

    // Drain between flippers
    if (this.by > ARENA_H + 10) {
      this.lives--;
      if (this.lives <= 0) {
        this.gameOver = true;
        this.lastA = input.a;
        return 'gameover';
      }
      this.launchBall();
      sound = 'die';
    }

    this.lastA = input.a;
    return sound;
  }

  public getStats(): ArcadeStats {
    return {
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      level: Math.floor(this.score / 1000) + 1,
      gameOver: this.gameOver,
      isMenu: this.isMenu,
      message: this.gameOver ? 'BALL DRAINED!' : undefined,
      subMessage: this.gameOver ? 'PRESS [A] TO RETRY' : '◀ / [B]: LEFT FLIPPER • ▶ / [A]: RIGHT FLIPPER',
    };
  }

  public renderEntities(palette: RetroPalette): React.ReactNode {
    const isLight = !!palette.isLightLcd;
    const pixelColor = palette.pixelOn;
    const bg = isLight ? palette.screenBg : '#000';
    const tableW = TABLE_R - TABLE_L;

    return (
      <View style={StyleSheet.absoluteFill}>
        {/* Left Cabinet Margin Telemetry */}
        <View style={{ position: 'absolute', left: 4, top: 18, width: TABLE_L - 8, alignItems: 'center', gap: 12 }}>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingHorizontal: 3, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.85 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 6.5, fontWeight: '900', color: pixelColor }}>BALL</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: '900', color: pixelColor }}>{this.lives}</Text>
          </View>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingHorizontal: 3, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.75 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 6, fontWeight: '900', color: pixelColor }}>MULT</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 9, fontWeight: '900', color: pixelColor }}>x{Math.floor(this.score / 1000) + 1}</Text>
          </View>
        </View>

        {/* Right Cabinet Margin Telemetry */}
        <View style={{ position: 'absolute', right: 4, top: 18, width: TABLE_L - 8, alignItems: 'center', gap: 12 }}>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingHorizontal: 3, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.85 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 6, fontWeight: '900', color: pixelColor }}>SCORE</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 8, fontWeight: '900', color: pixelColor }} numberOfLines={1}>
              {this.score}
            </Text>
          </View>
          <View style={{ borderWidth: 1, borderColor: pixelColor, paddingHorizontal: 3, paddingVertical: 3, width: '100%', alignItems: 'center', opacity: 0.75 }}>
            <Text style={{ fontFamily: 'monospace', fontSize: 6, fontWeight: '900', color: pixelColor }}>BEST</Text>
            <Text style={{ fontFamily: 'monospace', fontSize: 8, fontWeight: '900', color: pixelColor }} numberOfLines={1}>
              {this.highScore}
            </Text>
          </View>
        </View>

        {/* Outer Table Cabinet */}
        <View
          style={{
            position: 'absolute',
            left: TABLE_L - 3,
            top: 5,
            width: tableW + 6,
            bottom: 5,
            borderTopWidth: 2,
            borderLeftWidth: 2,
            borderRightWidth: 2,
            borderColor: pixelColor,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            opacity: 0.35,
          }}
        />

        {/* Inner Playfield Wall */}
        <View
          style={{
            position: 'absolute',
            left: TABLE_L,
            top: 8,
            width: tableW,
            bottom: 8,
            borderTopWidth: 2,
            borderLeftWidth: 2,
            borderRightWidth: 2,
            borderColor: pixelColor,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
          }}
        />

        {/* Top Rollover Lanes (R • D • 8) */}
        <View
          style={{
            position: 'absolute',
            left: TABLE_L + 34,
            top: 16,
            width: tableW - 68,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            opacity: 0.55,
          }}
        >
          {['R', 'D', '8'].map((ch) => (
            <View key={ch} style={{ alignItems: 'center', gap: 2 }}>
              <View style={{ width: 2, height: 10, backgroundColor: pixelColor }} />
              <Text style={{ fontFamily: 'monospace', fontSize: 7, fontWeight: '900', color: pixelColor }}>{ch}</Text>
            </View>
          ))}
        </View>

        {/* Center Playfield Diamond Emblem */}
        <View
          style={{
            position: 'absolute',
            left: 146,
            top: 132,
            width: 28,
            height: 28,
            borderWidth: 1.2,
            borderColor: pixelColor,
            opacity: 0.18,
            transform: [{ rotate: '45deg' }],
          }}
        />

        {/* Left & Right Angled Slingshot Guides */}
        <View
          style={{
            position: 'absolute',
            left: TABLE_L + 8,
            top: 148,
            width: 22,
            height: 36,
            borderLeftWidth: 2,
            borderBottomWidth: 2,
            borderColor: pixelColor,
            opacity: 0.45,
            transform: [{ skewY: '24deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            right: 320 - TABLE_R + 8,
            top: 148,
            width: 22,
            height: 36,
            borderRightWidth: 2,
            borderBottomWidth: 2,
            borderColor: pixelColor,
            opacity: 0.45,
            transform: [{ skewY: '-24deg' }],
          }}
        />

        {/* Multi-Ring Illuminated Pop Bumpers */}
        {this.bumpers.map((b, i) => (
          <View
            key={`bp-${i}`}
            style={{
              position: 'absolute',
              left: b.x - b.r - 2,
              top: b.y - b.r - 2,
              width: (b.r + 2) * 2,
              height: (b.r + 2) * 2,
              borderRadius: b.r + 2,
              borderWidth: 1.5,
              borderColor: pixelColor,
              backgroundColor: b.flash > 0 ? pixelColor : 'transparent',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: b.r * 2 - 4,
                height: b.r * 2 - 4,
                borderRadius: b.r - 2,
                borderWidth: 1.5,
                borderColor: b.flash > 0 ? bg : pixelColor,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: 'monospace', fontSize: 7, fontWeight: '900', color: b.flash > 0 ? bg : pixelColor }}>
                {b.pts}
              </Text>
            </View>
          </View>
        ))}

        {/* Left Flipper + Pivot Cap */}
        <View
          style={{
            position: 'absolute',
            left: TABLE_L + 6,
            top: 198,
            width: 82,
            height: 9,
            borderRadius: 5,
            backgroundColor: pixelColor,
            justifyContent: 'center',
            paddingLeft: 3,
            transform: [{ rotate: this.leftUp ? '-24deg' : '16deg' }],
          }}
        >
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: bg }} />
        </View>

        {/* Right Flipper + Pivot Cap */}
        <View
          style={{
            position: 'absolute',
            left: 172,
            top: 198,
            width: 82,
            height: 9,
            borderRadius: 5,
            backgroundColor: pixelColor,
            justifyContent: 'center',
            alignItems: 'flex-end',
            paddingRight: 3,
            transform: [{ rotate: this.rightUp ? '24deg' : '-16deg' }],
          }}
        >
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: bg }} />
        </View>

        {/* Drain Warning Marker */}
        <Text
          style={{
            position: 'absolute',
            bottom: 8,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: 'monospace',
            fontSize: 6.5,
            fontWeight: '900',
            color: pixelColor,
            opacity: 0.45,
          }}
        >
          ▼ ▼
        </Text>

        {/* Metallic Pinball with Specular Highlight */}
        <View
          style={{
            position: 'absolute',
            left: this.bx - this.br,
            top: this.by - this.br,
            width: this.br * 2,
            height: this.br * 2,
            borderRadius: this.br,
            backgroundColor: pixelColor,
            justifyContent: 'flex-start',
            alignItems: 'flex-start',
            padding: 2,
          }}
        >
          <View style={{ width: 2.5, height: 2.5, borderRadius: 1.5, backgroundColor: bg, opacity: 0.8 }} />
        </View>

        {this.isMenu && (
          <View style={styles.menuOverlay}>
            <View style={[styles.menuCard, { backgroundColor: isLight ? palette.screenBg : '#111', borderColor: pixelColor }]}>
              <Text style={[styles.menuTitle, { color: pixelColor }]}>PINBALL DX</Text>
              <Text style={[styles.menuSub, { color: pixelColor }]}>RETRO FLIPPERS & BUMPERS</Text>
              <Text style={[styles.menuPrompt, { color: pixelColor }]}>PRESS [A] TO LAUNCH</Text>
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
