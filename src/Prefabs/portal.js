// src/Prefabs/portal.js
import * as THREE from 'three';
import { criarSprite } from '../Materials/sprite.js';

const textureLoader = new THREE.TextureLoader();

export async function criarPortal(nome, x = 0, y = 0) {
  const portal = new THREE.Group();
  portal.name = nome;
  portal.userData.tag = 'portal';

  // Soleira / base de pedra para o portal assentar firmemente na plataforma
  const basePedra = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.22, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  basePedra.position.set(0, -0.68, -0.05);
  portal.add(basePedra);

  // Porta (fechada inicialmente)
  const portaSprite = await criarSprite('assets/Sprites/Objects/DoorClosed.png', 1.35);
  portaSprite.position.set(0, 0.05, 0);
  portal.add(portaSprite);

  // Indicador luminoso por cima da porta (cinzento fechado -> esmeralda/ciano aberto)
  const aura = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 16),
    new THREE.MeshBasicMaterial({ color: 0x64748b })
  );
  aura.position.set(0, 0.88, 0.05);
  portal.add(aura);

  const openTex = await textureLoader.loadAsync('assets/Sprites/Objects/DoorOpen.png');
  openTex.colorSpace = THREE.SRGBColorSpace;
  openTex.magFilter = THREE.NearestFilter;
  openTex.minFilter = THREE.NearestFilter;

  portal.userData.aberto = false;
  portal.abrirPortal = () => {
    portal.userData.aberto = true;
    portaSprite.material.map = openTex;
    portaSprite.material.needsUpdate = true;
    aura.material.color.setHex(0x10b981);
  };

  portal.position.set(x, y, 1);
  return portal;
}