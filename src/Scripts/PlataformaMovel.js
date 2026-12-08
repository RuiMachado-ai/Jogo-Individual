export class PlataformaMovel {
  #rb;
  #pontoA;
  #pontoB;
  #destinoAtual;
  velocidade = 1.5;

  constructor(object, pontoA, pontoB, velocidade = 1.5) {
    this.object = object;
    this.object.userData.script = this;
    this.#pontoA = pontoA;
    this.#pontoB = pontoB;
    this.#destinoAtual = pontoB;
    this.velocidade = velocidade;
  }

  start() {
    this.#rb = this.object.userData.rigidBody;
  }

  fixedUpdate(dt) {
    if (!this.#rb) return;
    const pos = this.#rb.translation();
    const dx = this.#destinoAtual.x - pos.x;
    const dy = this.#destinoAtual.y - pos.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.08) {
      this.#destinoAtual =
        this.#destinoAtual === this.#pontoB ? this.#pontoA : this.#pontoB;
      return;
    }

    const step = this.velocidade * (dt || 1 / 60);
    const nx = pos.x + (dx / dist) * step;
    const ny = pos.y + (dy / dist) * step;

    this.#rb.setNextKinematicTranslation({ x: nx, y: ny });
  }
}