// src/Scripts/Player.js
// Controla o jogador: movimento, salto, vidas, coletáveis, power-up e portal.
import { Input } from './Input.js';
import { destruirObjeto, raycast } from './Fisica.js';

// ---------- Efeitos sonoros (ficheiros em public/assets/Sounds) ----------
const somMoeda = new Audio('assets/Sounds/Coin1.mp3');
const somChave = new Audio('assets/Sounds/Key1.mp3');
const somPortal = new Audio('assets/Sounds/Portal1.mp3');

// Toca uma cópia do som, para o mesmo efeito poder sobrepor-se (ex.: várias moedas seguidas)
function tocarSom(base, volume = 0.6) {
  const audio = base.cloneNode();
  audio.volume = volume;
  audio.play().catch(() => {}); 
}

export class Player {
  
  #playerRb;
  #physics; 
  #horizontal = 0; 
  #grounded = false; 
  #jumpPressed = false; 
  #initialPosition; 
  #myAnimation;
  #baseScaleX = 0.5;
  #isInvulnerable = false; 
  #bloqueado = false; 
  #portalUnlocked = false;
  #baseSpeed;
  #powerUpTimeout = null;
  #checkpointIndex = -1; 

 
  movementSpeed = 3.5;
  jumpPower = 8.5;
  lives = 3;
  lifeImages = []; 
  keysCollected = 0;
  totalKeys = 3;
  score = 0;
  portalRef = null;
  nextLevelUrl = 'nivel2.html';

  checkpoints = [];

  constructor(object) {
    this.object = object;
    this.object.userData.script = this;
  }

  start() {
    this.#baseSpeed = this.movementSpeed;
    this.#playerRb = this.object.userData.rigidBody;
    this.#physics = this.object.userData.physics;
    this.#myAnimation = this.object.userData.animator;
    this.#baseScaleX = Math.abs(this.object.scale.x) || 0.5;
    this.#initialPosition = {
      x: this.object.position.x,
      y: this.object.position.y,
    };

    this.keysCollected = 0;
    this.#checkpointIndex = -1;
    this.#portalUnlocked = false;
    this.#bloqueado = false;
    this.score = parseInt(localStorage.getItem('scoreTotal') || '0', 10) || 0;

    // Se o nível foi reiniciado por um inimigo, mantém as vidas que sobraram;
    // numa entrada normal no nível começa com 3 vidas
    const reiniciado = sessionStorage.getItem('reiniciarNivel') === '1';
    sessionStorage.removeItem('reiniciarNivel');
    this.lives = reiniciado
      ? parseInt(sessionStorage.getItem('vidasRestantes') || '3', 10)
      : 3;

    this.#updateLivesHUD();
    this.#updateHUD();
  }

  // Lê o input e trata do salto (corre a cada frame)
  update() {
    if (this.#bloqueado) {
      this.#horizontal = 0;
      return;
    }

    this.#horizontal = Input.getAxis('Horizontal');

    // Vira o sprite para o lado em que o jogador se move
    if (this.#horizontal > 0.05) {
      this.object.scale.x = this.#baseScaleX;
    } else if (this.#horizontal < -0.05) {
      this.object.scale.x = -this.#baseScaleX;
    }

    // Só salta no chão e uma vez por pressão da tecla (sem duplo salto)
    const jump = Input.getButton('Jump');
    if (jump && !this.#jumpPressed && this.#grounded) {
      this.#playerRb.setLinvel(
        { x: this.#playerRb.linvel().x, y: this.jumpPower },
        true
      );
      this.#grounded = false;
    }
    this.#jumpPressed = jump;
  }

  // Corre em passo fixo, em sincronia com a física
  fixedUpdate() {
    this.#checkGrounded();
    this.#updateCheckpoint();
    this.#handleMovement();
  }

  // Colisão com objetos sólidos: plataformas, inimigos e limite do mundo
  onCollisionEnter(other) {
    if (!other || !other.userData || this.#bloqueado) return;

    if (other.userData.tag === 'platform') {
      this.#grounded = true;
    } else if (other.userData.tag === 'enemy') {
      if (this.#isInvulnerable) return;
      this.#hitByEnemy(); // inimigo: reinicia o nível
    } else if (other.userData.tag === 'limit') {
      this.#takeDamage(); // queda no vazio: volta ao último checkpoint
    }
  }

  // Contacto com sensores: chaves, moedas, caixas e portal
  onTriggerEnter(other) {
    if (!other || !other.userData || this.#bloqueado) return;

    if (other.userData.tag === 'key') {
      this.keysCollected++;
      this.score += 100;
      destruirObjeto(other);
      tocarSom(somChave);
      this.#updateHUD();

      // Com todas as chaves, o portal abre
      if (this.keysCollected >= this.totalKeys && !this.#portalUnlocked) {
        this.#portalUnlocked = true;
        this.portalRef?.abrirPortal?.();
      }
    } else if (other.userData.tag === 'coin') {
      this.score += 50;
      destruirObjeto(other);
      tocarSom(somMoeda);
      this.#updateHUD();
    } else if (other.userData.tag === 'box') {
      this.score += 25;
      destruirObjeto(other);
      this.#activatePowerUp();
      this.#updateHUD();
    } else if (other.userData.tag === 'portal') {
      if (this.keysCollected >= this.totalKeys) {
        // Pequena pausa para o som ser ouvido antes de mudar de página
        this.#bloqueado = true;
        tocarSom(somPortal, 0.7);
        localStorage.setItem('scoreTotal', String(this.score));
        setTimeout(() => {
          window.location.href = this.nextLevelUrl;
        }, 600);
      }
    }
  }

  // Tocou num inimigo: perde 1 vida e o nível reinicia desde o início
  #hitByEnemy() {
    if (this.#bloqueado) return;
    this.#bloqueado = true;
    this.lives--;
    this.#updateLivesHUD();
    this.#clearPowerUp();
    this.#myAnimation?.setBool?.('isDead', true);

    // Sem vidas: fim de jogo
    if (this.lives <= 0) {
      localStorage.setItem('scoreTotal', String(this.score));
      setTimeout(() => {
        window.location.href = 'gameover.html';
      }, 500);
      return;
    }

    // Guarda as vidas restantes e recarrega o nível
    sessionStorage.setItem('vidasRestantes', String(this.lives));
    sessionStorage.setItem('reiniciarNivel', '1');
    setTimeout(() => {
      window.location.reload();
    }, 500);
  }

  // Atualiza o ponto de respawn quando o jogador passa por um checkpoint
  #updateCheckpoint() {
    if (!this.#playerRb || this.checkpoints.length === 0) return;
    const x = this.#playerRb.translation().x;

    for (let i = this.#checkpointIndex + 1; i < this.checkpoints.length; i++) {
      if (x >= this.checkpoints[i].x) {
        this.#checkpointIndex = i;
        this.#initialPosition = {
          x: this.checkpoints[i].x,
          y: this.checkpoints[i].y,
        };
      }
    }
  }

  // Dispara um raio para baixo para saber se o jogador pisa uma plataforma
  #checkGrounded() {
    if (!this.#playerRb || !this.#physics) return;
    const pos = this.#playerRb.translation();
    const hit = raycast(this.#physics, { x: pos.x, y: pos.y - 0.35 }, { x: 0, y: -1 }, 0.25);
    const onGround = Boolean(hit && hit.userData?.tag === 'platform');

    if (onGround && this.#playerRb.linvel().y <= 0.1) {
      this.#grounded = true;
    } else if (!onGround && this.#playerRb.linvel().y > 0.2) {
      this.#grounded = false;
    } else if (!onGround && this.#playerRb.linvel().y < -1.5) {
      this.#grounded = false;
    }
  }

  // Queda no vazio: perde 1 vida e volta ao último checkpoint
  #takeDamage() {
    this.lives--;
    this.#updateLivesHUD();

    if (this.lives <= 0) {
      this.#bloqueado = true;
      this.#clearPowerUp();
      this.#myAnimation?.setBool?.('isDead', true);
      localStorage.setItem('scoreTotal', String(this.score));
      setTimeout(() => {
        window.location.href = 'gameover.html';
      }, 500);
      return;
    }

    this.#playerRb.setTranslation(
      { x: this.#initialPosition.x, y: this.#initialPosition.y },
      true
    );
    this.#playerRb.setLinvel({ x: 0, y: 0 }, true);
    this.#grounded = false;
  }

  // Power-up: mais velocidade e invulnerabilidade durante 4 segundos
  #activatePowerUp() {
    if (this.#powerUpTimeout) {
      clearTimeout(this.#powerUpTimeout);
    }

    this.movementSpeed = this.#baseSpeed * 1.4;
    this.#isInvulnerable = true;
    this.object.material?.color?.setHex?.(0x7dd3fc);

    this.#powerUpTimeout = setTimeout(() => {
      this.#clearPowerUp();
    }, 4000);
  }

  #clearPowerUp() {
    if (this.#powerUpTimeout) {
      clearTimeout(this.#powerUpTimeout);
      this.#powerUpTimeout = null;
    }
    this.movementSpeed = this.#baseSpeed;
    this.#isInvulnerable = false;
    this.object.material?.color?.setHex?.(0xffffff);
  }

  // Mostra apenas os corações correspondentes às vidas atuais
  #updateLivesHUD() {
    this.lifeImages.forEach((img, i) => {
      const perdida = i >= this.lives;
      img.classList.toggle('lost', perdida);
      img.hidden = perdida;
      img.style.display = perdida ? 'none' : '';
    });
  }

  // Atualiza pontuação e chaves no HUD
  #updateHUD() {
    const scoreEl = document.getElementById('hud-score') || document.getElementById('scoreValue');
    const keysEl = document.getElementById('hud-keys');
    if (scoreEl) scoreEl.textContent = `Pontos: ${this.score}`;
    if (keysEl) keysEl.textContent = `Chaves: ${this.keysCollected} / ${this.totalKeys}`;
  }

  // Aplica a velocidade horizontal e informa o Animator (idle/run/jump)
  #handleMovement() {
    if (!this.#playerRb) return;
    if (this.#myAnimation) {
      this.#myAnimation.setFloat?.('speed', Math.abs(this.#horizontal));
      this.#myAnimation.setBool?.('isGrounded', this.#grounded);
    }
    this.#playerRb.setLinvel(
      { x: this.#horizontal * this.movementSpeed, y: this.#playerRb.linvel().y },
      true
    );
  }
}