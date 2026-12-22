import './ui/styles.css';
import { GameEngine } from './core/gameState';
import { createPhaserGame } from './phaser/config';
import type { WorldScene } from './phaser/WorldScene';
import { LotusUI } from './ui/app';

const gameContainer = document.getElementById('game-container');
const uiRoot = document.getElementById('ui-root');

if (!gameContainer || !uiRoot) {
  throw new Error('Missing #game-container or #ui-root elements.');
}

const engine = new GameEngine();
let activeScene: WorldScene | null = null;

const { scene } = createPhaserGame(gameContainer, engine);
activeScene = scene;

new LotusUI(uiRoot, engine, () => activeScene);
