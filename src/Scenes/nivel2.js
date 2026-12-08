import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';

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
  scene.background = new THREE.Color(0x130b24);

  await RAPIER.init();
  const fisica = new RAPIER.World({ x: 0, y: -12.5 });
  const eventos = new RAPIER.EventQueue(true);

  const mundo = new THREE.Group();
  mundo.name = 'World';
  scene.add(mundo);

  const bgFundos = await criarBackground(0, 0, 0x311042);
  mundo.add(bgFundos);

  const nuvens = await criarNuvensCiclicas(14, 54);
  mundo.add(nuvens.grupo);

  // ---------- Plataformas Fixas do Nível 2 ----------
  const chao = new THREE.Group();
  chao.name = 'Ground';
  mundo.add(chao);

  // Setor 1
  const platInicio = await criarPlataforma('PlatInicio', -18.0, -2.5, 4);
  const platZ1Degrau = await criarPlataforma('PlatZ1Degrau', -14.2, -1.0, 3);
  const platZ1Baixo = await criarPlataforma('PlatZ1Baixo', -11.2, 0.5, 3);
  const platZ1Topo = await criarPlataforma('PlatZ1Topo', -8.4, 2.0, 3);

  // Setor 2
  const platZ2Centro = await criarPlataforma('PlatZ2Centro', -2.6, -1.0, 4);
  const platZ2Degrau = await criarPlataforma('PlatZ2Degrau', -1.4, 0.7, 3);
  const platZ2Topo = await criarPlataforma('PlatZ2Topo', 1.2, 2.3, 3);
  const platZ2MeioDir = await criarPlataforma('PlatZ2MeioDir', 6.4, 0.4, 3);

  // Setor 3
  const platZ3Baixo = await criarPlataforma('PlatZ3Baixo', 11.4, -1.5, 4);
  const platZ3Degrau = await criarPlataforma('PlatZ3Degrau', 13.6, 0.2, 3);
  const platZ3Topo = await criarPlataforma('PlatZ3Topo', 16.0, 1.8, 3);

  // Setor 4 + Trecho final alargado após a última chave
  const platZ4Meio = await criarPlataforma('PlatZ4Meio', 20.6, -0.5, 3);
  const platZ4Extra = await criarPlataforma('PlatZ4Extra', 23.6, -1.2, 4);
  const platSaida = await criarPlataforma('PlatSaida', 29.6, -2.2, 4);

  chao.add(
    platInicio,
    platZ1Degrau,
    platZ1Baixo,
    platZ1Topo,
    platZ2Centro,
    platZ2Degrau,
    platZ2Topo,
    platZ2MeioDir,
    platZ3Baixo,
    platZ3Degrau,
    platZ3Topo,
    platZ4Meio,
    platZ4Extra,
    platSaida
  );

  for (const plataforma of chao.children) {
    adicionarBoxCollider(fisica, plataforma);
  }

  // ---------- Plataformas Móveis (velocidades mais lentas para exigir ritmo) ----------
  const platElevador1 = await criarPlataforma('PlatElevador1', -6.0, -1.0, 2);
  addKinematicRigidbody(fisica, platElevador1);
  adicionarBoxCollider(fisica, platElevador1);
  mundo.add(platElevador1);
  const patrulhaElevador1 = new Patrulha(
    platElevador1,
    { x: -6.0, y: -2.3 },
    { x: -6.0, y: 1.4 },
    1.25,
    'y'
  );

  const platPonte1 = await criarPlataforma('PlatPonte1', 2.4, -1.5, 2);
  addKinematicRigidbody(fisica, platPonte1);
  adicionarBoxCollider(fisica, platPonte1);
  mundo.add(platPonte1);
  const patrulhaPonte1 = new Patrulha(
    platPonte1,
    { x: 0.4, y: -1.5 },
    { x: 4.4, y: -1.5 },
    1.35,
    'x'
  );

  const platElevador2 = await criarPlataforma('PlatElevador2', 8.8, -0.9, 2);
  addKinematicRigidbody(fisica, platElevador2);
  adicionarBoxCollider(fisica, platElevador2);
  mundo.add(platElevador2);
  const patrulhaElevador2 = new Patrulha(
    platElevador2,
    { x: 8.8, y: -2.2 },
    { x: 8.8, y: 0.8 },
    1.2,
    'y'
  );

  const platPonte2 = await criarPlataforma('PlatPonte2', 18.2, -1.3, 2);
  addKinematicRigidbody(fisica, platPonte2);
  adicionarBoxCollider(fisica, platPonte2);
  mundo.add(platPonte2);
  const patrulhaPonte2 = new Patrulha(
    platPonte2,
    { x: 16.4, y: -1.3 },
    { x: 19.4, y: -1.3 },
    1.35,
    'x'
  );

  const platPonte3 = await criarPlataforma('PlatPonte3', 26.6, -1.5, 2);
  addKinematicRigidbody(fisica, platPonte3);
  adicionarBoxCollider(fisica, platPonte3);
  mundo.add(platPonte3);
  const patrulhaPonte3 = new Patrulha(
    platPonte3,
    { x: 25.4, y: -1.5 },
    { x: 27.8, y: -1.5 },
    1.2,
    'x'
  );

  // ---------- 5 Chaves ----------
  const chave1 = await criarChave('Chave1', -8.4, 2.95);
  const chave2 = await criarChave('Chave2', 1.2, 3.25);
  const chave3 = await criarChave('Chave3', 6.4, 1.35);
  const chave4 = await criarChave('Chave4', 16.0, 2.75);
  const chave5 = await criarChave('Chave5', 20.6, 0.45);
  mundo.add(chave1, chave2, chave3, chave4, chave5);

  for (const chave of [chave1, chave2, chave3, chave4, chave5]) {
    adicionarCircleCollider(fisica, chave, true);
  }

  // ---------- Moedas e Caixas de Power-up ----------
  const moedas = [
    await criarMoeda('Moeda1', -11.2, 1.45),
    await criarMoeda('Moeda2', 2.4, -0.5),
    await criarMoeda('Moeda3', 11.4, -0.5),
    await criarMoeda('Moeda4', 23.6, -0.2),
    await criarMoeda('Moeda5', 27.8, -1.2),
  ];
  mundo.add(...moedas);
  for (const moeda of moedas) {
    adicionarCircleCollider(fisica, moeda, true);
  }

  // Caixa1 bem assente em cima da PlatZ1Degrau (sem tocar nas bordas/outras plataformas)
  const caixa1 = await criarCaixa('Caixa1', -14.2, 0.05);
  const caixa2 = await criarCaixa('Caixa2', 10.0, -0.5);
  mundo.add(caixa1, caixa2);
  for (const caixa of [caixa1, caixa2]) {
    adicionarCircleCollider(fisica, caixa, true);
  }

  // ---------- Portal Final assente na PlatSaida ----------
  const portalFinal = await criarPortal('PortalFinal', 30.3, -1.05);
  mundo.add(portalFinal);
  adicionarBoxCollider(fisica, portalFinal, 0.75, 0.85, 0, 0.05);
  portalFinal.userData.collider.setSensor(true);

  // ---------- Player ----------
  const player = await criarSprite('assets/Sprites/Player/Idle (1).png', 1.05);
  player.name = 'Player';
  player.userData.tag = 'player';
  player.position.set(-18.0, -1.3, 2);
  scene.add(player);

  adicionarRigidbody(fisica, player);
  adicionarBoxCollider(fisica, player, 0.65, 0.85, 0, 0);

  const playerAnimator = new Animator(player, await playerController());

  const limit = await createLimit(fisica, 0, -9, 230);
  mundo.add(limit);

  // ---------- Inimigos em Patrulha ----------
  const spider1 = await criarInimigo('SpiderN2_1', 'Spider', -2.6, -0.2);
  adicionarRigidbody(fisica, spider1);
  adicionarBoxCollider(fisica, spider1, 0.75, 0.65);
  mundo.add(spider1);
  const patrulhaSpider1 = new Patrulha(spider1, { x: -4.1, y: -0.2 }, { x: -1.1, y: -0.2 }, 2.1, 'x');

  const spider2 = await criarInimigo('SpiderN2_2', 'Spider', 11.4, -0.6);
  adicionarRigidbody(fisica, spider2);
  adicionarBoxCollider(fisica, spider2, 0.75, 0.65);
  mundo.add(spider2);
  const patrulhaSpider2 = new Patrulha(spider2, { x: 10.0, y: -0.6 }, { x: 12.8, y: -0.6 }, 2.3, 'x');

  const spider3 = await criarInimigo('SpiderN2_3', 'Spider', 20.6, 0.4);
  adicionarRigidbody(fisica, spider3);
  adicionarBoxCollider(fisica, spider3, 0.75, 0.65);
  mundo.add(spider3);
  const patrulhaSpider3 = new Patrulha(spider3, { x: 19.3, y: 0.4 }, { x: 21.9, y: 0.4 }, 2.2, 'x');

  // Inimigo a vigiar a entrada do trecho final após a última chave
  const spider4 = await criarInimigo('SpiderN2_4', 'Spider', 23.6, -0.3);
  adicionarRigidbody(fisica, spider4);
  adicionarBoxCollider(fisica, spider4, 0.75, 0.65);
  mundo.add(spider4);
  const patrulhaSpider4 = new Patrulha(spider4, { x: 22.1, y: -0.3 }, { x: 25.1, y: -0.3 }, 2.4, 'x');

  const bat1 = await criarInimigo('BatN2_1', 'Bat', -4.5, 1.8);
  addKinematicRigidbody(fisica, bat1);
  adicionarBoxCollider(fisica, bat1, 0.75, 0.65);
  mundo.add(bat1);
  const patrulhaBat1 = new Patrulha(bat1, { x: -7.5, y: 1.8 }, { x: -1.5, y: 1.8 }, 2.5, 'x');

  const bat2 = await criarInimigo('BatN2_2', 'Bat', 5.2, 2.2);
  addKinematicRigidbody(fisica, bat2);
  adicionarBoxCollider(fisica, bat2, 0.75, 0.65);
  mundo.add(bat2);
  const patrulhaBat2 = new Patrulha(bat2, { x: 2.5, y: 2.2 }, { x: 7.8, y: 2.2 }, 2.4, 'x');

  const bat3 = await criarInimigo('BatN2_3', 'Bat', 13.5, 0.8);
  addKinematicRigidbody(fisica, bat3);
  adicionarBoxCollider(fisica, bat3, 0.75, 0.65);
  mundo.add(bat3);
  const patrulhaBat3 = new Patrulha(bat3, { x: 11.0, y: 0.8 }, { x: 16.0, y: 0.8 }, 2.6, 'x');

  // ---------- Scripts ----------
  const playerScript = new Player(player);
  playerScript.totalKeys = 5;
  playerScript.portalRef = portalFinal;
  playerScript.nextLevelUrl = 'vitoria.html';
  playerScript.lifeImages = [
    ...document.querySelectorAll('#lives img, .lives img, #hud-lives img, #hud img[src*="Heart"]'),
  ];

  const cameraScript = new MainCamera(camera, scene);
  cameraScript.minX = -14.5;
  cameraScript.maxX = 26.5;
  cameraScript.minY = -1.8;
  cameraScript.maxY = 2.6;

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
    patrulhaElevador1,
    patrulhaPonte1,
    patrulhaElevador2,
    patrulhaPonte2,
    patrulhaPonte3,
    patrulhaSpider1,
    patrulhaSpider2,
    patrulhaSpider3,
    patrulhaSpider4,
    patrulhaBat1,
    patrulhaBat2,
    patrulhaBat3,
    spider1.userData.animator,
    spider2.userData.animator,
    spider3.userData.animator,
    spider4.userData.animator,
    bat1.userData.animator,
    bat2.userData.animator,
    bat3.userData.animator,
  ];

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
      for (const item of [chave1, chave2, chave3, chave4, chave5, caixa1, caixa2, ...moedas]) {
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