import Phaser from 'phaser';
import type { GameEngine } from '../core/gameState';
import { WorldScene } from './WorldScene';

export function createPhaserGame(
  parent: HTMLElement,
  engine: GameEngine,
): { game: Phaser.Game; scene: WorldScene } {
  const scene = new WorldScene(engine);
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#121716',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: parent.clientWidth || window.innerWidth,
      height: parent.clientHeight || window.innerHeight,
    },
    render: {
      antialias: true,
      pixelArt: false,
    },
    scene: [scene],
  };

  const game = new Phaser.Game(config);
  return { game, scene };
}
