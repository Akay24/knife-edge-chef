import { addAmbientBackdrop, burstFX, showInstructionsModal } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, PALETTE, SCENES } from '../config/constants';
import { saveManager } from '../storage/SaveManager';
import { createButton } from '../ui/Theme';
import { formatScore, getTextResolution } from '../utils/helpers';
export class MenuScene extends Phaser.Scene {
  constructor() { super(SCENES.MENU); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 22);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => burstFX(this, p.x, p.y, PALETTE.accent, 10));
    const { width, height } = this.scale; const res = getTextResolution();
    const g = this.add.graphics(); 
    g.fillStyle(PALETTE.board, 0.7).fillRoundedRect(width * 0.1, height * 0.78, width * 0.8, 36, 10);
    g.fillStyle(PALETTE.accent, 0.9).fillRoundedRect(width * 0.44, height * 0.74, 48, 28, 8);
    g.lineStyle(3, PALETTE.accentLight, 0.7).lineBetween(width / 2, height * 0.65, width / 2, height * 0.86);
    this.add.text(width / 2, Math.max(48, height * 0.12), `BEST  ${formatScore(saveManager.getBestScore())}`, { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '13px', fontStyle: 'bold', color: PALETTE.accentCss, backgroundColor: '#261c17', padding: { x: 14, y: 6 } }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.3, 'KNIFE-EDGE\nCHEF', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 44 : 60}px`, fontStyle: 'bold', color: PALETTE.textPrimary, align: 'center', lineSpacing: -4 }).setOrigin(0.5).setResolution(res);
    this.add.text(width / 2, height * 0.45, 'Tap to slice sliding ingredients right on the glowing line. 3 bad cuts end the shift!', { fontFamily: GAME_CONSTANTS.FONT_FAMILY, fontSize: `${width < 480 ? 13 : 15}px`, color: PALETTE.textSecondary, align: 'center', wordWrap: { width: Math.min(370, width - 36) } }).setOrigin(0.5).setResolution(res);
    const bw = Math.min(240, width - 64);
    createButton(this, width / 2, height * 0.58, { w: bw, h: 54, label: 'PLAY', primary: true, onClick: () => { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } });
    createButton(this, width / 2, height * 0.68, { w: Math.min(180, bw), h: 40, label: audioManager.isMuted() ? 'SOUND: OFF' : 'SOUND: ON', primary: false, onClick: () => { audioManager.unlock(); audioManager.toggleMute(); this.scene.restart(); } });
    createButton(this, width / 2, Math.min(height - 64, height * 0.77), {
      w: Math.min(180, bw),
      h: 40,
      label: 'HOW TO PLAY',
      primary: false,
      onClick: () => {
        audioManager.unlock();
        audioManager.playClick();
        showInstructionsModal(this, {"title":"KNIFE-EDGE CHEF","goal":"Slice each sliding ingredient right on the glowing center cut line to rack up combo multipliers. 3 misses end the shift.","desktop":"Space / Enter / Down or click to slice · Esc/P to pause","mobile":"Tap anywhere to slice · Top-right ❚❚ to pause","tip":"Center cuts award PERFECT ×5 bonus points."});
      },
    });

    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { audioManager.unlock(); audioManager.playClick(); this.scene.start(SCENES.GAME); } };
    window.addEventListener('keydown', onKey); const onResize = () => this.scene.restart();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    (window as unknown as Record<string, unknown>).__KNIFE_EDGE_CHEF__ = { state: 'MENU', bestScore: saveManager.getBestScore() };
  }
}
