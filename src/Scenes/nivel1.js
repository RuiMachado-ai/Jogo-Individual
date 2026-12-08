import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import GUI from 'lil-gui';

import { criarSprite } from '../Materials/sprite.js';
import { criarBackground, criarNuvensCiclicas } from '../Prefabs/background.js';
import { criarPlataforma } from '../Prefabs/plataforma.js';
import { criarMoeda } from '../Prefabs/moeda.js';
import { criarChave } from '../Prefabs/chave.js';
import { criarPortal } from '../Prefabs/portal.js';
import { criarCaixa } from '../Prefabs/caixa.js';
import { createLimit } from '../Prefabs/limit.js';
import { criarInimigo } from '../Prefabs/inimigo.js';
import { playerController } from '../Animation/playerController.js';

import {
  adicionarRigidbody,
  addKinematicRigidbody,
  adicionarBoxCollider,
  adicionarCircleCollider,
  sincronizarFisica,
  gerirColisoes,
} from '../Scripts/Fisica.js';
import { DebugFisica } from '../Scripts/DebugFisica.js';
import { Player } from '../Scripts/Player.js';
import { Animator } from '../Scripts/Animator.js';
import { MainCamera } from '../Scripts/MainCamera.js';
import { GameManager } from '../Scripts/GameManager.js';
import { Patrulha } from '../Scripts/Patrulha.js';
import { Time } from '../Scripts/Time.js';

async function main() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  document.body.appendChild(renderer.domElement);

  const TAMANHO_CAMERA = 5.5;
  const camera = new THREE.OrthographicCamera();
  camera.position.z = 10;

  function ajustarEcra() {
    const aspeto = window.innerWidth / window.innerHeight;
    camera.left = -TAMANHO_CAMERA * aspeto;
    camera.right = TAMANHO_CAMERA * aspeto;
    camera.top = TAMANHO_CAMERA;
    camera.bottom = -TAMANHO_CAMERA;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  ajustarEcra();
  window.addEventListener('resize', ajustarEcra);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);

  await RAPIER.init();
  const fisica = new RAPIER.World({ x: 0, y: -12.5 });
  const eventos = new RAPIER.EventQueue(true);

  const mundo = new THREE.Group();
  mundo.name = 'World';
  scene.add(mundo);

  const bgFundos = await criarBackground(0, 0, 0x1e293b);
  mundo.add(bgFundos);

  const nuvens = await criarNuvensCiclicas(10, 42);
  mundo.add(nuvens.grupo);

  // ---------- Plataformas Fixas (percurso mais longo e com escadaria) ----------
  const chao = new THREE.Group();
  chao.name = 'Ground';
  mundo.add(chao);

  // Trecho 1: Início e subida esquerda
  const platInicial = await criarPlataforma('PlatInicial', -17.0, -2.5, 4);
  const platDegrau1 = await criarPlataforma('PlatDegrau1', -13.2, -1.0, 3);
  const platDegrau2 = await criarPlataforma('PlatDegrau2', -10.2, 0.5, 3);
  const platEsquerdaAlta = await criarPlataforma('PlatEsquerdaAlta', -7.4, 2.0, 3);

  // Trecho 2: Vale central e torre alta
  const platMeioBaixo = await criarPlataforma('PlatMeioBaixo', -1.4, -1.4, 4);
  const platDegrauTopo1 = await criarPlataforma('PlatDegrauTopo1', -0.4, 0.3, 3);
  const platDegrauTopo2 = await criarPlataforma('PlatDegrauTopo2', 1.4, 1.8, 3);
  const platTopoCentro = await criarPlataforma('PlatTopoCentro', 3.4, 3.2, 3);

  // Trecho 3: Ala direita e desvio antes do portal
  const platDireitaBaixo = await criarPlataforma('PlatDireitaBaixo', 10.2, -1.3, 4);
  const platDireitaDegrau = await criarPlataforma('PlatDireitaDegrau', 12.6, 0.3, 3);
  const platDireitaAlta = await criarPlataforma('PlatDireitaAlta', 15.0, 1.8, 3);
  const platDesvioFinal = await criarPlataforma('PlatDesvioFinal', 18.4, -0.8, 3);
  const platPreSaida = await criarPlataforma('PlatPreSaida', 21.4, -1.8, 3);
  const platSaida = await criarPlataforma('PlatSaida', 25.2, -2.3, 4);

  chao.add(
    platInicial,
    platDegrau1,
    platDegrau2,
    platEsquerdaAlta,
    platMeioBaixo,
    platDegrauTopo1,
    platDegrauTopo2,
    platTopoCentro,
    platDireitaBaixo,
    platDireitaDegrau,
    platDireitaAlta,
    platDesvioFinal,
    platPreSaida,
    platSaida
  );

  for (const plataforma of chao.children) {
    adicionarBoxCollider(fisica, plataforma);
  }

  // ---------- Elevador Vertical (em poço livre) ----------
  const platElevador = await criarPlataforma('PlatElevador', -4.6, -1.0, 2);
  addKinematicRigidbody(fisica, platElevador);
  adicionarBoxCollider(fisica, platElevador);
  mundo.add(platElevador);
  const patrulhaElevador = new Patrulha(
    platElevador,
    { x: -4.6, y: -2.2 },
    { x: -4.6, y: 0.4 },
    1.15,
    'y'
  );

  // ---------- Pontes Móveis Horizontais ----------
  const platMovelHoriz1 = await criarPlataforma('PlatMovelHoriz1', 6.4, -1.4, 2);
  addKinematicRigidbody(fisica, platMovelHoriz1);
  adicionarBoxCollider(fisica, platMovelHoriz1);
  mundo.add(platMovelHoriz1);
  const patrulhaHoriz1 = new Patrulha(
    platMovelHoriz1,
    { x: 4.8, y: -1.4 },
    { x: 8.0, y: -1.4 },
    1.25,
    'x'
  );

  const platMovelHoriz2 = await criarPlataforma('PlatMovelHoriz2', 23.3, -2.0, 2);
  addKinematicRigidbody(fisica, platMovelHoriz2);
  adicionarBoxCollider(fisica, platMovelHoriz2);
  mundo.add(platMovelHoriz2);
  const patrulhaHoriz2 = new Patrulha(
    platMovelHoriz2,
    { x: 22.5, y: -2.0 },
    { x: 24.0, y: -2.0 },
    1.1,
    'x'
  );

  // ---------- 3 Chaves em pontos altos/extremos ----------
  const chave1 = await criarChave('Chave1', -7.4, 2.95);
  const chave2 = await criarChave('Chave2', 3.4, 4.15);
  const chave3 = await criarChave('Chave3', 15.0, 2.75);
  mundo.add(chave1, chave2, chave3);

  for (const chave of [chave1, chave2, chave3]) {
    adicionarCircleCollider(fisica, chave, true);
  }

  // ---------- Moedas e Caixas de Power-up ----------
  const moedas = [
    await criarMoeda('Moeda1', -10.2, 1.45),
    await criarMoeda('Moeda2', 1.4, 2.75),
    await criarMoeda('Moeda3', 6.4, -0.4),
    await criarMoeda('Moeda4', 10.2, -0.3),
    await criarMoeda('Moeda5', 18.4, 0.15),
    await criarMoeda('Moeda6', 21.4, -0.85),
  ];
  mundo.add(...moedas);
  for (const moeda of moedas) {
    adicionarCircleCollider(fisica, moeda, true);
  }

  const caixa1 = await criarCaixa('Caixa1', 8.5, -0.3);
  const caixa2 = await criarCaixa('Caixa2', 17.0, 0.2);
  mundo.add(caixa1, caixa2);
  for (const caixa of [caixa1, caixa2]) {
    adicionarCircleCollider(fisica, caixa, true);
  }

  // ---------- Portal assente na PlatSaida ----------
  const portal = await criarPortal('PortalNivel1', 25.9, -1.15);
  mundo.add(portal);
  adicionarBoxCollider(fisica, portal, 0.75, 0.85, 0, 0.05);
  portal.userData.collider.setSensor(true);

  // ---------- Player ----------
  const player = await criarSprite('assets/Sprites/Player/Idle (1).png', 1.05);
  player.name = 'Player';
  player.userData.tag = 'player';
  player.position.set(-17.0, -1.3, 2);
  scene.add(player);

  adicionarRigidbody(fisica, player);
  adicionarBoxCollider(fisica, player, 0.65, 0.85, 0, 0);

  const playerAnimator = new Animator(player, await playerController());

  const limit = await createLimit(fisica, 0, -9, 190);
  mundo.add(limit);

  // ---------- Inimigos Terrestres (apenas aranhas no Nível 1) ----------
  const spider1 = await criarInimigo('Spider1', 'Spider', -1.4, -0.6);
  adicionarRigidbody(fisica, spider1);
  adicionarBoxCollider(fisica, spider1, 0.75, 0.65);
  mundo.add(spider1);
  const patrulhaSpider1 = new Patrulha(spider1, { x: -2.9, y: -0.6 }, { x: 0.1, y: -0.6 }, 1.85, 'x');

  const spider2 = await criarInimigo('Spider2', 'Spider', 10.2, -0.4);
  adicionarRigidbody(fisica, spider2);
  adicionarBoxCollider(fisica, spider2, 0.75, 0.65);
  mundo.add(spider2);
  const patrulhaSpider2 = new Patrulha(spider2, { x: 8.7, y: -0.4 }, { x: 11.7, y: -0.4 }, 2.05, 'x');

  const spider3 = await criarInimigo('Spider3', 'Spider', 18.4, 0.1);
  adicionarRigidbody(fisica, spider3);
  adicionarBoxCollider(fisica, spider3, 0.75, 0.65);
  mundo.add(spider3);
  const patrulhaSpider3 = new Patrulha(spider3, { x: 17.1, y: 0.1 }, { x: 19.7, y: 0.1 }, 2.1, 'x');

  const spider4 = await criarInimigo('Spider4', 'Spider', 21.4, -0.9);
  adicionarRigidbody(fisica, spider4);
  adicionarBoxCollider(fisica, spider4, 0.75, 0.65);
  mundo.add(spider4);
  const patrulhaSpider4 = new Patrulha(spider4, { x: 20.2, y: -0.9 }, { x: 22.6, y: -0.9 }, 2.15, 'x');

  // ---------- Scripts ----------
  const playerScript = new Player(player);
  playerScript.totalKeys = 3;
  playerScript.portalRef = portal;
  playerScript.nextLevelUrl = 'nivel2.html';
  playerScript.lifeImages = [
    ...document.querySelectorAll('#lives img, .lives img, #hud-lives img, #hud img[src*="Heart"]'),
  ];

  const cameraScript = new MainCamera(camera, scene);
  cameraScript.minX = -14.0;
  cameraScript.maxX = 22.0;
  cameraScript.minY = -1.8;
  cameraScript.maxY = 2.8;

  const gameManager = new GameManager();
  gameManager.pauseMenu = document.querySelector('#pauseMenu');

  const debugFisica = new DebugFisica(scene, fisica);
  if (debugFisica.lines) debugFisica.lines.visible = false;

  const scripts = [
    debugFisica,
    playerScript,
    playerAnimator,
    cameraScript,
    gameManager,
    patrulhaElevador,
    patrulhaHoriz1,
    patrulhaHoriz2,
    patrulhaSpider1,
    patrulhaSpider2,
    patrulhaSpider3,
    patrulhaSpider4,
    spider1.userData.animator,
    spider2.userData.animator,
    spider3.userData.animator,
    spider4.userData.animator,
  ];

  try {
    const gui = new GUI({ title: 'Inspector' });
    gui.add(playerScript, 'movementSpeed', 1, 10, 0.1);
    gui.add(playerScript, 'jumpPower', 5, 16, 0.5);
    gui.add(gameManager, 'isPaused').listen();
    gui.add(playerAnimator, 'currentState').listen();
    if (debugFisica.lines) {
      gui.add(debugFisica.lines, 'visible').name('Debug Física');
    }
  } catch (e) {
    console.warn('lil-gui não carregado:', e);
  }

  const PASSO_FIXO = 1 / 50;
  fisica.timestep = PASSO_FIXO;
  let acumulador = 0;
  let tempoAnterior = performance.now();

  for (const script of scripts) script.start?.();

  renderer.setAnimationLoop((agora) => {
    const dt = Math.min((agora - tempoAnterior) / 1000, 0.1) * Time.timeScale;
    tempoAnterior = agora;

    if (Time.timeScale > 0) {
      nuvens.atualizar(dt);

      const t = agora * 0.004;
      for (const item of [chave1, chave2, chave3, caixa1, caixa2, ...moedas]) {
        if (item.parent) {
          item.position.y += Math.sin(t + item.position.x) * 0.0025;
        }
      }
    }

    for (const script of scripts) script.update?.(dt);

    acumulador += dt;
    while (acumulador >= PASSO_FIXO) {
      for (const script of scripts) script.fixedUpdate?.(PASSO_FIXO);
      fisica.step(eventos);
      gerirColisoes(fisica, eventos);
      acumulador -= PASSO_FIXO;
    }

    sincronizarFisica(scene);

    for (const script of scripts) script.lateUpdate?.(dt);

    renderer.render(scene, camera);
  });
}

main().catch(console.error);