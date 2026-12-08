import * as THREE from 'three';

// Desenha as caixas de colisão (colliders) e raios de debug a verde
export class DebugFisica {
  static #rays = [];

  // Desenha um raio a partir de uma posição (origin), com a direção e o comprimento indicados
  static drawRay(origin, direction) {
    DebugFisica.#rays.push(
      origin.x,
      origin.y,
      origin.x + direction.x,
      origin.y + direction.y
    );
  }

  constructor(scene, fisica) {
    this.fisica = fisica;
    this.linhas = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x00ff00 })
    );
    this.linhas.position.z = 5; // sempre à frente de tudo
    this.linhas.frustumCulled = false;
    scene.add(this.linhas);
  }

  fixedUpdate() {
    DebugFisica.#rays = []; // os raios são desenhados de novo em cada passo fixo
  }

  update() {
    if (!this.linhas.visible) return;
    // [x0, y0, x1, y1, ...]: colliders + raios
    const vertices = [...this.fisica.debugRender().vertices, ...DebugFisica.#rays];
    const posicoes = new Float32Array((vertices.length / 2) * 3);
    for (let i = 0, j = 0; i < vertices.length; i += 2, j += 3) {
      posicoes[j] = vertices[i];
      posicoes[j + 1] = vertices[i + 1];
    }
    this.linhas.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(posicoes, 3)
    );
  }
}