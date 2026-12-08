// src/Prefabs/background.js
import * as THREE from 'three';
import { criarSprite } from '../Materials/sprite.js';

// minX / maxX: zona do mundo que o fundo tem de cobrir
export async function criarBackground(x = 0, y = 0, tintHex = 0x1e293b, minX = -30, maxX = 90) {
  const fundos = new THREE.Group();
  fundos.name = 'Backgrounds';
  fundos.position.set(x, y, 0);

  // Painéis largos lado a lado, até cobrir todo o nível
  const larguraPainel = 14;
  const quantidade = Math.ceil((maxX - minX) / larguraPainel) + 1;
  for (let i = 0; i < quantidade; i++) {
    const bg = await criarSprite('assets/Sprites/Objects/BG.png', larguraPainel);
    bg.position.set(minX + i * larguraPainel, 0.5, -2);
    bg.material.color.setHex(tintHex);
    bg.material.opacity = 0.35;
    bg.material.depthWrite = false;
    fundos.add(bg);
  }

  return fundos;
}

export async function criarNuvensCiclicas(quantidade = 6, limiteX = 16) {
  const grupo = new THREE.Group();
  grupo.name = 'CloudsGroup';
  const nuvens = [];

  for (let i = 0; i < quantidade; i++) {
    const nuvem = await criarSprite('assets/Sprites/Parts/2.png', 1.8 + (i % 3) * 0.45);
    nuvem.material.color.setHex(0x94a3b8);
    nuvem.material.opacity = 0.14;
    nuvem.material.depthWrite = false;

    const startX = -limiteX + (i / Math.max(quantidade - 1, 1)) * (limiteX * 2);
    const startY = 1.0 + (i % 4) * 1.25;
    nuvem.position.set(startX, startY, -1);
    nuvem.userData.speed = 0.7 + (i % 3) * 0.3;

    grupo.add(nuvem);
    nuvens.push(nuvem);
  }

  function atualizar(dt) {
    for (const nuvem of nuvens) {
      nuvem.position.x += nuvem.userData.speed * dt;
      if (nuvem.position.x > limiteX) {
        nuvem.position.x = -limiteX;
        nuvem.position.y = 0.8 + Math.random() * 3.8;
      }
    }
  }

  return { grupo, atualizar };
}