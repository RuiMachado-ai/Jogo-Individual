import './menu.css';
import { MainMenu } from '../Scripts/MainMenu.js';

const menu = new MainMenu();
menu.levelToLoad = 'nivel1';


document.getElementById('btn-play').addEventListener('click', () => {
  menu.newGame();
});

document.getElementById('btn-quit').addEventListener('click', () => {
  menu.quitGame();
});