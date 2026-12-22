export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export const PALETTE = { bgDeep: 0x16110e, panel: 0x261c17, accent: 0xfb923c, accentLight: 0xfed7aa, board: 0x78350f, danger: 0xef4444, textPrimary: '#fff7ed', textSecondary: '#fed7aa', textMuted: '#fdba74', accentCss: '#fb923c' } as const;
export const GAME_CONSTANTS = { GAME_ID: 'GAME-010', TITLE: 'KNIFE-EDGE CHEF', STORAGE_KEY: 'knife_edge_chef_v1', FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif", MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace" } as const;
export const SCENES = { BOOT: 'BootScene', PRELOAD: 'PreloadScene', MENU: 'MenuScene', GAME: 'GameScene', PAUSE: 'PauseScene', GAME_OVER: 'GameOverScene' } as const;
