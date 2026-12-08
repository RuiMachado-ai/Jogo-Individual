// src/Prefabs/plataforma.js
import * as THREE from 'three';
import { criarSprite } from '../Materials/sprite.js';

// cor (opcional): cor hexadecimal multiplicada pelo sprite, para dar um tema ao nível
export async function criarPlataforma(nome, x = 0, y = 0, blocos = 3, cor = null) {
  const plataforma = new THREE.Group();
  plataforma.name = nome;
  plataforma.userData.tag = 'platform';

  const larguraBloco = 1.0;
  const inicioX = -((blocos - 1) * larguraBloco) / 2;

  for (let i = 0; i < blocos; i++) {
    let spritePath = 'assets/Sprites/Parts/2.png';
    if (i === 0) spritePath = 'assets/Sprites/Parts/1.png';
    else if (i === blocos - 1) spritePath = 'assets/Sprites/Parts/3.png';

    const parte = await criarSprite(spritePath, 1.0);
    parte.position.set(inicioX + i * larguraBloco, 0, 0);
    if (cor !== null) parte.material.color.setHex(cor);
    plataforma.add(parte);
  }

  plataforma.position.set(x, y, 1);
  return plataforma;
}