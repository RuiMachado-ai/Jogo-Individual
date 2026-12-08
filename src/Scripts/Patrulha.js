export class Patrulha {
  #rb;
  #dir = 1;
  #baseScaleX;

  constructor(object, pontoA, pontoB, velocidade = 1.8, eixo = 'x') {
    this.object = object;
    this.pontoA = pontoA;
    this.pontoB = pontoB;
    this.velocidade = velocidade;
    this.eixo = eixo;
    this.#baseScaleX = Math.abs(object.scale.x) || 0.85;
  }

  start() {
    this.#rb = this.object.userData.rigidBody;
    if (this.#rb) {
      this.#rb.setTranslation(
        { x: this.object.position.x, y: this.object.position.y },
        true
      );
    }
    this.#aplicarDirecaoVisual(this.#dir);
  }

  fixedUpdate(dt) {
    if (!this.#rb) return;

    const pos = this.#rb.translation();
    const atual = pos[this.eixo];
    const minVal = Math.min(this.pontoA[this.eixo], this.pontoB[this.eixo]);
    const maxVal = Math.max(this.pontoA[this.eixo], this.pontoB[this.eixo]);

    if (atual >= maxVal) this.#dir = -1;
    else if (atual <= minVal) this.#dir = 1;

    if (this.eixo === 'x') {
      this.#aplicarDirecaoVisual(this.#dir);
      const bodyType = this.#rb.bodyType?.();
      // 2 = KinematicPositionBased no Rapier2D
      if (bodyType === 2) {
        const nextX = pos.x + this.#dir * this.velocidade * dt;
        this.#rb.setNextKinematicTranslation({ x: nextX, y: pos.y });
      } else {
        this.#rb.setLinvel({ x: this.#dir * this.velocidade, y: this.#rb.linvel().y }, true);
      }
    } else {
      const bodyType = this.#rb.bodyType?.();
      if (bodyType === 2) {
        const nextY = pos.y + this.#dir * this.velocidade * dt;
        this.#rb.setNextKinematicTranslation({ x: pos.x, y: nextY });
      } else {
        this.#rb.setLinvel({ x: this.#rb.linvel().x, y: this.#dir * this.velocidade }, true);
      }
    }
  }

  #aplicarDirecaoVisual(dir) {
    if (dir > 0) {
      this.object.scale.x = this.#baseScaleX;
    } else if (dir < 0) {
      this.object.scale.x = -this.#baseScaleX;
    }
  }
}