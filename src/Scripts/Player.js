import { Input } from './Input.js';
import { destruirObjeto, raycast } from './Fisica.js';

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
  #portalUnlocked = false;
  #baseSpeed;
  #powerUpTimeout = null;

  movementSpeed = 3.5;
  jumpPower = 8.5;
  lives = 3;
  lifeImages = [];
  keysCollected = 0;
  totalKeys = 3;
  score = 0;
  portalRef = null;
  nextLevelUrl = 'nivel2.html';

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
    this.#portalUnlocked = false;
    this.score = parseInt(localStorage.getItem('scoreTotal') || '0', 10) || 0;
    this.#updateHUD();
  }

  update() {
    this.#horizontal = Input.getAxis('Horizontal');

    if (this.#horizontal > 0.05) {
      this.object.scale.x = this.#baseScaleX;
    } else if (this.#horizontal < -0.05) {
      this.object.scale.x = -this.#baseScaleX;
    }

    // Só permite saltar quando toca numa plataforma (sem duplo salto no ar)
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

  fixedUpdate() {
    this.#checkGrounded();
    this.#handleMovement();
  }

  onCollisionEnter(other) {
    if (!other || !other.userData) return;

    if (other.userData.tag === 'platform') {
      this.#grounded = true;
    } else if (other.userData.tag === 'enemy') {
      if (this.#isInvulnerable) return;
      this.#takeDamage();
    } else if (other.userData.tag === 'limit') {
      this.#takeDamage();
    }
  }

  onTriggerEnter(other) {
    if (!other || !other.userData) return;

    if (other.userData.tag === 'key') {
      this.keysCollected++;
      this.score += 100;
      destruirObjeto(other);
      this.#updateHUD();

      if (this.keysCollected >= this.totalKeys && !this.#portalUnlocked) {
        this.#portalUnlocked = true;
        this.portalRef?.abrirPortal?.();
      }
    } else if (other.userData.tag === 'coin') {
      this.score += 50;
      destruirObjeto(other);
      this.#updateHUD();
    } else if (other.userData.tag === 'box') {
      this.score += 25;
      destruirObjeto(other);
      this.#activatePowerUp();
      this.#updateHUD();
    } else if (other.userData.tag === 'portal') {
      if (this.keysCollected >= this.totalKeys) {
        localStorage.setItem('scoreTotal', String(this.score));
        window.location.href = this.nextLevelUrl;
      }
    }
  }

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

  #takeDamage() {
    this.lives--;
    const heart = this.lifeImages[this.lives];
    if (heart) {
      heart.classList.add('lost');
      heart.hidden = true;
      heart.style.display = 'none';
    }

    if (this.lives <= 0) {
      this.#clearPowerUp();

      if (this.#myAnimation) {
        this.#myAnimation.setBool?.('isDead', true);
      }
      localStorage.setItem('scoreTotal', String(this.score));
      setTimeout(() => {
        window.location.href = 'gameover.html';
      }, 400);
      return;
    }

    this.#playerRb.setTranslation(
      { x: this.#initialPosition.x, y: this.#initialPosition.y },
      true
    );
    this.#playerRb.setLinvel({ x: 0, y: 0 }, true);
    this.#grounded = false;
  }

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

  #updateHUD() {
    const scoreEl = document.getElementById('hud-score') || document.getElementById('scoreValue');
    const keysEl = document.getElementById('hud-keys');
    if (scoreEl) scoreEl.textContent = `Pontos: ${this.score}`;
    if (keysEl) keysEl.textContent = `Chaves: ${this.keysCollected} / ${this.totalKeys}`;
  }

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