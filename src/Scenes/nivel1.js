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

// Afasta horizontalmente tudo no nível (1 = original; maior = mais espaço entre plataformas)
const ESCALA_X = 1.25;
const X = (x) => x * ESCALA_X;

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

  // Atalhos que aplicam a escala horizontal às posições
  const plat = (nome, x, y, n) => criarPlataforma(nome, X(x), y, n);
  const moeda = (nome, x, y) => criarMoeda(nome, X(x), y);
  const chave = (nome, x, y) => criarChave(nome, X(x), y);
  const caixa = (nome, x, y) => criarCaixa(nome, X(x), y);

  // ---------- Plataformas Fixas ----------
  const chao = new THREE.Group();
  chao.name = 'Ground';
  mundo.add(chao);

  // Trecho 1: Início e subida esquerda
  const platInicial = await plat('PlatInicial', -17.0, -2.5, 4);
  const platDegrau1 = await plat('PlatDegrau1', -13.2, -1.0, 3);
  const platDegrau2 = await plat('PlatDegrau2', -10.2, 0.5, 3);
  const platEsquerdaAlta = await plat('PlatEsquerdaAlta', -7.4, 2.0, 3);

  // Trecho 2: Vale central e torre alta
  const platMeioBaixo = await plat('PlatMeioBaixo', -1.4, -1.4, 4);
  const platDegrauTopo1 = await plat('PlatDegrauTopo1', -0.4, 0.3, 3);
  const platDegrauTopo2 = await plat('PlatDegrauTopo2', 1.4, 1.8, 3);
  const platTopoCentro = await plat('PlatTopoCentro', 3.4, 3.2, 3);

  // Trecho 3: Ala direita e desvio
  const platDireitaBaixo = await plat('PlatDireitaBaixo', 10.2, -1.3, 4);
  const platDireitaDegrau = await plat('PlatDireitaDegrau', 12.6, 0.3, 3);
  const platDireitaAlta = await plat('PlatDireitaAlta', 15.0, 1.8, 3);
  const platDesvioFinal = await plat('PlatDesvioFinal', 18.4, -0.8, 3);
  const platPreSaida = await plat('PlatPreSaida', 21.4, -1.8, 3);
  const platDescanso = await plat('PlatDescanso', 25.2, -2.3, 4); // zona de descanso

  // Trecho 4: escadaria ascendente com chave no topo
  const platT4a = await plat('PlatT4a', 29.4, -1.6, 3);
  const platT4b = await plat('PlatT4b', 32.4, -0.1, 3);
  const platT4c = await plat('PlatT4c', 35.4, 1.4, 3);
  const platT4Alta = await plat('PlatT4Alta', 38.4, 2.9, 3);

  // Trecho 5: descida, chave escondida e travessia final
  const platT5a = await plat('PlatT5a', 42.4, 0.9, 3);
  const platT5b = await plat('PlatT5b', 45.4, -0.6, 3);
  const platChave5 = await plat('PlatChave5', 50.0, 1.0, 2);
  const platSaida = await plat('PlatSaida', 55.0, -1.2, 4);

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
    platDescanso,
    platT4a,
    platT4b,
    platT4c,
    platT4Alta,
    platT5a,
    platT5b,
    platChave5,
    platSaida
  );

  for (const plataforma of chao.children) {
    adicionarBoxCollider(fisica, plataforma);
  }

  // ---------- Elevador Vertical ----------
  const platElevador = await plat('PlatElevador', -4.6, -1.0, 2);
  addKinematicRigidbody(fisica, platElevador);
  adicionarBoxCollider(fisica, platElevador);
  mundo.add(platElevador);
  const patrulhaElevador = new Patrulha(
    platElevador,
    { x: X(-4.6), y: -2.2 },
    { x: X(-4.6), y: 0.4 },
    1.15,
    'y'
  );

  // ---------- Ponte Móvel Horizontal 1 (não toca nas plataformas vizinhas) ----------
  const platMovelHoriz1 = await plat('PlatMovelHoriz1', 5.7, -1.4, 2);
  addKinematicRigidbody(fisica, platMovelHoriz1);
  adicionarBoxCollider(fisica, platMovelHoriz1);
  mundo.add(platMovelHoriz1);
  const patrulhaHoriz1 = new Patrulha(
    platMovelHoriz1,
    { x: X(4.2), y: -1.4 },
    { x: X(7.2), y: -1.4 },
    1.25,
    'x'
  );

  // ---------- Ponte Móvel Horizontal 3 (fosso final) ----------
  const platMovelHoriz3 = await plat('PlatMovelHoriz3', 48.6, -1.2, 2);
  addKinematicRigidbody(fisica, platMovelHoriz3);
  adicionarBoxCollider(fisica, platMovelHoriz3);
  mundo.add(platMovelHoriz3);
  const patrulhaHoriz3 = new Patrulha(
    platMovelHoriz3,
    { x: X(48.6), y: -1.2 },
    { x: X(51.6), y: -1.2 },
    1.3,
    'x'
  );

  // ---------- 5 Chaves (o portal só abre com todas) ----------
  const chave1 = await chave('Chave1', -7.4, 2.95);
  const chave2 = await chave('Chave2', 3.4, 4.15);
  const chave3 = await chave('Chave3', 15.0, 2.75);
  const chave4 = await chave('Chave4', 38.4, 3.85);
  const chave5 = await chave('Chave5', 50.0, 1.95);
  const chaves = [chave1, chave2, chave3, chave4, chave5];
  mundo.add(...chaves);

  for (const c of chaves) {
    adicionarCircleCollider(fisica, c, true);
  }

  // ---------- Moedas e Caixas de Power-up ----------
  const moedas = [
    await moeda('Moeda1', -10.2, 1.45),
    await moeda('Moeda2', 1.4, 2.75),
    await moeda('Moeda3', 6.4, -0.4),
    await moeda('Moeda4', 10.2, -0.3),
    await moeda('Moeda5', 18.4, 0.15),
    await moeda('Moeda6', 21.4, -0.85),
    await moeda('Moeda7', 29.4, -0.7),
    await moeda('Moeda8', 32.4, 0.8),
    await moeda('Moeda9', 42.4, 1.8),
    await moeda('Moeda10', 54.0, -0.3),
  ];
  mundo.add(...moedas);
  for (const m of moedas) {
    adicionarCircleCollider(fisica, m, true);
  }

  const caixa1 = await caixa('Caixa1', 8.5, -0.3);
  const caixa2 = await caixa('Caixa2', 17.0, 0.2);
  const caixa3 = await caixa('Caixa3', 45.4, 0.5);
  const caixas = [caixa1, caixa2, caixa3];
  mundo.add(...caixas);
  for (const c of caixas) {
    adicionarCircleCollider(fisica, c, true);
  }

  // ---------- Portal no fim do nível (assente na PlatSaida) ----------
  const portal = await criarPortal('PortalNivel1', X(55.7), -0.05);
  mundo.add(portal);
  adicionarBoxCollider(fisica, portal, 0.75, 0.85, 0, 0.05);
  portal.userData.collider.setSensor(true);

  // ---------- Player ----------
  const player = await criarSprite('assets/Sprites/Player/Idle (1).png', 1.05);
  player.name = 'Player';
  player.userData.tag = 'player';
  player.position.set(X(-17.0), -1.3, 2);
  scene.add(player);

  adicionarRigidbody(fisica, player);
  adicionarBoxCollider(fisica, player, 0.65, 0.85, 0, 0);

  const playerAnimator = new Animator(player, await playerController());

  const limit = await createLimit(fisica, 0, -9, 190);
  mundo.add(limit);

  // ---------- Inimigos Terrestres (aranhas) ----------
  // A largura da patrulha mantém-se; só o ponto central acompanha a escala
  const aranhas = [];
  const patrulhasAranhas = [];

  async function adicionarAranha(nome, x, y, xMin, xMax, velocidade) {
    const cx = X(x);
    const spider = await criarInimigo(nome, 'Spider', cx, y);
    adicionarRigidbody(fisica, spider);
    adicionarBoxCollider(fisica, spider, 0.75, 0.65);
    mundo.add(spider);
    aranhas.push(spider);
    patrulhasAranhas.push(
      new Patrulha(
        spider,
        { x: cx + (xMin - x), y },
        { x: cx + (xMax - x), y },
        velocidade,
        'x'
      )
    );
  }

  await adicionarAranha('Spider1', -1.4, -0.6, -2.9, 0.1, 1.85);
  await adicionarAranha('Spider2', 10.2, -0.4, 8.7, 11.7, 2.05);
  await adicionarAranha('Spider3', 18.4, 0.1, 17.1, 19.7, 2.1);
  await adicionarAranha('Spider4', 21.4, -0.9, 20.2, 22.6, 2.15);
  await adicionarAranha('Spider5', 35.4, 2.2, 34.4, 36.4, 2.2);
  await adicionarAranha('Spider6', 42.4, 1.7, 41.5, 43.3, 2.3);

  // ---------- Inimigo Voador (acima das plataformas) ----------
  const bat1X = X(45.8);
  const bat1 = await criarInimigo('Bat1', 'Bat', bat1X, 2.8);
  addKinematicRigidbody(fisica, bat1);
  adicionarBoxCollider(fisica, bat1, 0.75, 0.65);
  mundo.add(bat1);
  const patrulhaBat1 = new Patrulha(
    bat1,
    { x: bat1X - 1.8, y: 2.8 },
    { x: bat1X + 1.7, y: 2.8 },
    2.3,
    'x'
  );

  // ---------- Scripts ----------
  const playerScript = new Player(player);
  playerScript.totalKeys = chaves.length;
  playerScript.portalRef = portal;
  playerScript.nextLevelUrl = 'nivel2.html';
  // Checkpoints usados nas quedas no vazio (x, y de respawn), ordenados por x
  playerScript.checkpoints = [
    { x: X(12.6), y: 1.5 },
    { x: X(25.2), y: -1.1 },
    { x: X(38.4), y: 4.1 },
  ];
  playerScript.lifeImages = [
    ...document.querySelectorAll('#lives img, .lives img, #hud-lives img, #hud img[src*="Heart"]'),
  ];

  const cameraScript = new MainCamera(camera, scene);
  cameraScript.minX = X(-14.0);
  cameraScript.maxX = X(52.0);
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
    patrulhaHoriz3,
    ...patrulhasAranhas,
    patrulhaBat1,
    ...aranhas.map((s) => s.userData.animator),
    bat1.userData.animator,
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

      // Pequena oscilação dos coletáveis
      const t = agora * 0.004;
      for (const item of [...chaves, ...caixas, ...moedas]) {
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