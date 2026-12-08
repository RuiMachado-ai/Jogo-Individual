// src/Animation/enemyController.js
import { createAnimation } from './animation.js';

export async function enemyController(prefixo = 'Spider') {
  const walk = await createAnimation(`assets/Sprites/Enemies/${prefixo}`, 2, 8);

  return {
    initialState: 'walk',
    parameters: {},
    states: {
      walk: {
        animation: walk,
        loop: true,
      },
    },
    transitions: [],
  };
}