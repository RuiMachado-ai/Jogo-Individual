import { criarSprite } from '../Materials/sprite.js';

export async function criarCaixa(nome, x = 0, y = 0) {
  const caixa = await criarSprite('assets/Sprites/Objects/Box.png', 0.95);
  caixa.name = nome;
  caixa.userData.tag = 'box';
  caixa.position.set(x, y, 1.2);
  return caixa;
}