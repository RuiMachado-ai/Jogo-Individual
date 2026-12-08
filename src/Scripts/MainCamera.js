import * as THREE from 'three';

export class MainCamera {
  #player;
  #offset;
  #desiredPosition = new THREE.Vector3();

  // Suavização do movimento da câmara (0 = não mexe, 1 = colado)
  smoothSpeed = 8;

  // Limites opcionais do cenário (ajusta conforme o tamanho de cada nível)
  minX = -5.5;
  maxX = 5.5;
  minY = -2.0;
  maxY = 2.5;

  constructor(object, scene) {
    this.object = object;
    this.scene = scene;
  }

  start() {
    this.#player = this.scene.getObjectByName('Player');
    this.#offset = new THREE.Vector3(0, 0.8, 10);

    if (this.#player) {
      this.object.position.set(
        THREE.MathUtils.clamp(this.#player.position.x + this.#offset.x, this.minX, this.maxX),
        THREE.MathUtils.clamp(this.#player.position.y + this.#offset.y, this.minY, this.maxY),
        this.#offset.z
      );
    }
  }

  lateUpdate(dt = 0.016) {
    if (!this.#player || !this.#offset) return;

    const targetX = THREE.MathUtils.clamp(
      this.#player.position.x + this.#offset.x,
      this.minX,
      this.maxX
    );
    const targetY = THREE.MathUtils.clamp(
      this.#player.position.y + this.#offset.y,
      this.minY,
      this.maxY
    );

    this.#desiredPosition.set(targetX, targetY, this.#offset.z);

    // Suavização independente da taxa de frames
    const alpha = 1 - Math.exp(-this.smoothSpeed * Math.max(dt, 0.001));
    this.object.position.lerp(this.#desiredPosition, alpha);
  }
}