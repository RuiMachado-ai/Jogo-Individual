// src/Prefabs/inimigo.js
import { criarSprite } from '../Materials/sprite.js';
import { Animator } from '../Scripts/Animator.js';
import { enemyController } from '../Animation/enemyController.js';

export async function criarInimigo(nome, tipo = 'Spider', x = 0, y = 0) {
  const inimigo = await criarSprite(`assets/Sprites/Enemies/${tipo} (1).png`, 0.9);
  inimigo.name = nome;
  inimigo.userData.tag = 'enemy';
  inimigo.position.set(x, y, 1.5);

  const controller = await enemyController(tipo);
  inimigo.userData.animator = new Animator(inimigo, controller);

  return inimigo;
}