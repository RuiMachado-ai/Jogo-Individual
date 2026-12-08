// src/Animation/playerController.js
import { createAnimation } from './animation.js';

export async function playerController() {
  const idle = await createAnimation('assets/Sprites/Player/Idle', 1, 2);
  const run = await createAnimation('assets/Sprites/Player/Run', 2, 10);
  const jump = await createAnimation('assets/Sprites/Player/Jump', 1, 2);
  const dead = await createAnimation('assets/Sprites/Player/Dead', 1, 2);

  return {
    initialState: 'idle',
    parameters: {
      speed: 0,
      isGrounded: true,
      isDead: false,
    },
    states: {
      idle: { animation: idle, loop: true },
      run: { animation: run, loop: true },
      jump: { animation: jump, loop: false },
      dead: { animation: dead, loop: false },
    },
    transitions: [
      { from: 'idle', to: 'run', condition: (p) => p.speed > 0.1 && p.isGrounded },
      { from: 'run', to: 'idle', condition: (p) => p.speed <= 0.1 && p.isGrounded },
      { from: 'idle', to: 'jump', condition: (p) => !p.isGrounded },
      { from: 'run', to: 'jump', condition: (p) => !p.isGrounded },
      { from: 'jump', to: 'idle', condition: (p) => p.isGrounded && p.speed <= 0.1 },
      { from: 'jump', to: 'run', condition: (p) => p.isGrounded && p.speed > 0.1 },
      { from: '*', to: 'dead', condition: (p) => p.isDead },
    ],
  };
}