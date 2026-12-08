// src/Scripts/GameManager.js
import { Input } from './Input.js';
import { Time } from './Time.js';

export class GameManager {
  isPaused = false;
  #pausePressed = false;
  pauseMenu = null;

  

  start() {
    const btnPause = document.getElementById('btnPause');
    const btnResume = document.getElementById('btnResume');

    if (btnPause) {
      btnPause.onclick = () => {
        if (!this.isPaused) this.pauseGame();
      };
    }

    if (btnResume) {
      btnResume.onclick = () => {
        if (this.isPaused) this.resumeGame();
      };
    }

    this.resumeGame();
  }

  update() {
    const pause = Input.getButton('Pause');
    if (pause && !this.#pausePressed) {
      if (this.isPaused) this.resumeGame();
      else this.pauseGame();
    }
    this.#pausePressed = pause;
  }

  pauseGame() {
    this.isPaused = true;
    Time.timeScale = 0;
    if (this.pauseMenu) {
      this.pauseMenu.hidden = false;
      this.pauseMenu.classList.add('active');
    }
  }

  resumeGame() {
    this.isPaused = false;
    Time.timeScale = 1;
    if (this.pauseMenu) {
      this.pauseMenu.hidden = true;
      this.pauseMenu.classList.remove('active');
    }
  }
}