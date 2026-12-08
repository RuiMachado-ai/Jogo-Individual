import { criarSprite as createSprite } from '../Materials/sprite.js';
import { adicionarBoxCollider as addBoxCollider } from '../Scripts/Fisica.js';

export async function createLimit(physics, x, y, length = 40) {
  const limit = await createSprite('assets/Sprites/Parts/2.png');
  limit.name = 'ScreenLimit';
  limit.userData.tag = 'limit';
  limit.scale.set(length, 1, 1);
  limit.position.set(x, y, 0);
  limit.visible = false;
  addBoxCollider(physics, limit);
  return limit;
}