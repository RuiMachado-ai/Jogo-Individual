import { criarSprite } from '../Materials/sprite.js';

export async function criarChave(nome, x = 0, y = 0) {
  const chave = await criarSprite('assets/Sprites/Objects/Key.png');
  chave.name = nome;
  chave.userData.tag = 'key';
  chave.scale.set(0.8, 0.8, 1);
  chave.position.set(x, y, 1);
  return chave;
}