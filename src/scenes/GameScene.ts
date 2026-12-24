import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';
interface Item { x: number; w: number; h: number; color: number; speed: number; sliced: boolean; splitOffset: number; }
const COLORS = [0xfb923c, 0x22c55e, 0xef4444, 0xfacc15, 0xc084fc];
export class GameScene extends Phaser.Scene {
  private state: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private badgeText!: Phaser.GameObjects.Text;
  private score = 0; private combo = 0; private strikes = 0;
  private knifeAnim = 0; private item!: Item; private feedbackT = 0;
  constructor() { super(SCENES.GAME); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.state = 'PLAYING'; this.score = 0; this.combo = 0; this.strikes = 0; this.knifeAnim = 0; this.feedbackT = 0;
    this.spawnItem();
    this.gfx = this.add.graphics();
    const res = getTextResolution();
    this.scoreText = this.add.text(20, 18, '0', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: '32px', fontStyle: 'bold', color: PALETTE.textPrimary }).setResolution(res).setDepth(5);
    this.badgeText = this.add.text(this.scale.width / 2, this.scale.height * 0.34, '', { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '18px', fontStyle: 'bold', color: PALETTE.accentCss }).setOrigin(0.5).setResolution(res).setDepth(5);
    const pBtn = this.add.text(this.scale.width - 24, 24, '⏸', { fontSize: '24px', color: '#fff7ed' }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(5);
    pBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.pauseGame(); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.x > this.scale.width - 70 && p.y < 70) return; this.slice(); });
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') { e.preventDefault(); this.slice(); } else if (e.code === 'Escape' || e.code === 'KeyP') this.pauseGame(); };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    platformAdapter.reportGameStart(); this.expose();
  }
  private spawnItem(): void {
    const w = 68 + Math.random() * 24;
    this.item = {
      x: -w,
      w,
      h: 42 + Math.random() * 14,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      speed: 250 + Math.min(340, this.score * 9),
      sliced: false,
      splitOffset: 0,
    };
  }
  private slice(): void {
    if (this.state !== 'PLAYING' || this.item.sliced) return;
    audioManager.unlock();
    this.knifeAnim = 1;
    const cutX = this.scale.width / 2;
    const dist = Math.abs(this.item.x - cutX);
    if (dist <= 16) {
      this.combo += 1; this.score += 3 * Math.min(5, this.combo);
      this.item.sliced = true; this.badgeText.setText(`PERFECT ×${Math.min(5, this.combo)}`).setColor('#4ade80');
      audioManager.playClick();
    } else if (dist <= 44) {
      this.combo += 1; this.score += 1 * Math.min(3, this.combo);
      this.item.sliced = true; this.badgeText.setText('GOOD CUT').setColor('#fed7aa');
      audioManager.playClick();
    } else {
      this.registerMiss('BAD CUT!');
    }
    this.feedbackT = 0.7;
    this.expose();
  }
  private registerMiss(label: string): void {
    this.combo = 0; this.strikes += 1;
    this.badgeText.setText(label).setColor('#ef4444');
    this.feedbackT = 0.8;
    this.cameras.main.shake(140, 0.008);
    audioManager.playCrash();
    if (this.strikes >= 3) { this.triggerGameOver(); return; }
    this.item.sliced = true;
  }
  public pauseGame(): void { if (this.state !== 'PLAYING') return; this.state = 'PAUSED'; this.scene.pause(); this.scene.launch(SCENES.PAUSE); this.expose(); }
  public resumeFromPause(): void { if (this.state !== 'PAUSED') return; this.state = 'PLAYING'; this.scene.resume(); this.expose(); }
  private triggerGameOver(): void {
    if (this.state === 'GAME_OVER') return;
    this.state = 'GAME_OVER'; audioManager.playCrash();
    const isNewBest = saveManager.recordRun(this.score, this.score, 0); const bestScore = saveManager.getBestScore();
    platformAdapter.reportScore(this.score); this.expose();
    this.scene.launch(SCENES.GAME_OVER, { score: this.score, bestScore, isNewBest });
  }
  public update(_t: number, d: number): void {
    if (this.state !== 'PLAYING') return;
    const dt = Math.min(d / 1000, 0.05);
    const { width, height } = this.scale;
    const boardY = height * 0.64;
    const cutX = width / 2;
    this.knifeAnim = Math.max(0, this.knifeAnim - dt * 5.2);
    if (this.feedbackT > 0) { this.feedbackT -= dt; if (this.feedbackT <= 0) this.badgeText.setText(''); }
    if (!this.item.sliced) {
      this.item.x += this.item.speed * dt;
      if (this.item.x - this.item.w / 2 > width + 20) {
        this.registerMiss('MISSED!');
        if (this.state === 'PLAYING') this.spawnItem();
      }
    } else {
      this.item.splitOffset += dt * 160;
      if (this.item.splitOffset > 110) this.spawnItem();
    }
    const g = this.gfx; g.clear();
    
    // Warm overhead glow
    g.fillStyle(PALETTE.accent, 0.08).fillCircle(cutX, boardY - 60, 170);
    // Cutting board
    g.fillStyle(0x451a03, 1).fillRoundedRect(width * 0.06, boardY + 18, width * 0.88, 32, 10);
    g.fillStyle(PALETTE.board, 1).fillRoundedRect(width * 0.06, boardY, width * 0.88, 28, 8);
    // Glowing target zone
    g.fillStyle(PALETTE.accent, 0.2).fillRect(cutX - 18, boardY - 78, 36, 106);
    g.lineStyle(2, PALETTE.accentLight, 0.9).lineBetween(cutX, boardY - 96, cutX, boardY + 28);
    // Ingredient
    const it = this.item;
    if (!it.sliced) {
      g.fillStyle(it.color, 1).fillRoundedRect(it.x - it.w / 2, boardY - it.h, it.w, it.h, 10);
      g.fillStyle(0xffffff, 0.25).fillRoundedRect(it.x - it.w / 2 + 8, boardY - it.h + 6, it.w - 16, 8, 4);
      g.lineStyle(2, 0x000000, 0.35).lineBetween(it.x, boardY - it.h + 2, it.x, boardY - 2);
    } else {
      g.fillStyle(it.color, 1).fillRoundedRect(it.x - it.w / 2 - it.splitOffset, boardY - it.h, it.w / 2 - 2, it.h, 8);
      g.fillStyle(it.color, 1).fillRoundedRect(it.x + 2 + it.splitOffset, boardY - it.h, it.w / 2 - 2, it.h, 8);
    }
    // Knife blade drop
    const ky = boardY - 170 + (1 - this.knifeAnim) * -40 + this.knifeAnim * 110;
    g.fillStyle(0xe2e8f0, 0.95).fillRect(cutX - 5, ky, 10, 82);
    g.fillStyle(0x94a3b8, 0.9).fillTriangle(cutX - 5, ky + 82, cutX + 5, ky + 82, cutX, ky + 96);
    g.fillStyle(0x27272a, 1).fillRoundedRect(cutX - 10, ky - 26, 20, 28, 4);
    // Strike hearts / pips
    for (let i = 0; i < 3; i++) {
      g.fillStyle(i < 3 - this.strikes ? PALETTE.danger : 0x3f2e26, 1).fillCircle(width / 2 - 28 + i * 28, 34, 8);
    }
    this.scoreText.setText(formatScore(this.score));
  }
  private expose(): void { (window as unknown as Record<string, unknown>).__KNIFE_EDGE_CHEF__ = { state: this.state, score: this.score, strikes: this.strikes }; }
}
