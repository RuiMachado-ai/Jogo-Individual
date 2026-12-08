import { criarSprite } from '../Materials/sprite.js';

export async function criarMoeda(nome, x = 0, y = 0) {
  const moeda = await criarSprite('assets/Sprites/Objects/Coin.png');
  moeda.name = nome;
  moeda.userData.tag = 'coin';
  moeda.scale.set(0.7, 0.7, 1);
  moeda.position.set(x, y, 1);
  return moeda;
}