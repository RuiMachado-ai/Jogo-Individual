// src/Scripts/PlataformaFragil.js
// Plataforma que treme quando o jogador está em cima, desaparece e volta a aparecer.
import * as THREE from 'three';

export class PlataformaFragil {
  #estado = 'parada'; // parada | aviso | ausente
  #tempo = 0;
  #baseX;
  #caixa; // limites da plataforma no mundo

  tempoAviso = 0.7; // segundos a tremer antes de cair
  tempoAusente = 2.5; // segundos até reaparecer

  constructor(object, player) {
    this.object = object;
    this.player = player;
    this.#baseX = object.position.x;
    this.#caixa = new THREE.Box3().setFromObject(object);
  }

  // O jogador está em cima da plataforma?
  #jogadorEmCima() {
    const p = this.player.position;
    const vy = this.player.userData.rigidBody?.linvel().y ?? 0;
    const dy = p.y - this.#caixa.max.y;
    return (
      p.x > this.#caixa.min.x - 0.1 &&
      p.x < this.#caixa.max.x + 0.1 &&
      dy > 0.2 &&
      dy < 0.9 &&
      Math.abs(vy) < 0.5
    );
  }

  update(dt) {
    if (this.#estado === 'parada') {
      if (this.#jogadorEmCima()) {
        this.#estado = 'aviso';
        this.#tempo = 0;
      }
    } else if (this.#estado === 'aviso') {
      this.#tempo += dt;
      // Tremor visual (o collider não se move)
      this.object.position.x = this.#baseX + Math.sin(this.#tempo * 60) * 0.04;

      if (this.#tempo >= this.tempoAviso) {
        this.object.position.x = this.#baseX;
        this.object.visible = false;
        this.object.userData.collider?.setEnabled(false);
        this.#estado = 'ausente';
        this.#tempo = 0;
      }
    } else if (this.#estado === 'ausente') {
      this.#tempo += dt;
      if (this.#tempo >= this.tempoAusente) {
        this.object.visible = true;
        this.object.userData.collider?.setEnabled(true);
        this.#estado = 'parada';
      }
    }
  }
}