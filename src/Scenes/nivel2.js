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
import { PlataformaFragil } from '../Scripts/PlataformaFragil.js';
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
  scene.background = new THREE.Color(0x130b24);

  await RAPIER.init();
  const fisica = new RAPIER.World({ x: 0, y: -12.5 });
  const eventos = new RAPIER.EventQueue(true);

  const mundo = new THREE.Group();
  mundo.name = 'World';
  scene.add(mundo);

  const bgFundos = await criarBackground(0, 0, 0x311042, -30, 90);
  mundo.add(bgFundos);

  const nuvens = await criarNuvensCiclicas(23, 90);
  mundo.add(nuvens.grupo);

  // Atalhos que aplicam a escala horizontal às posições
    // Cores do tema do nível 2
  const COR_PLAT = 0xc4b5fd; // roxo
  const COR_FRAGIL = 0xfb923c; // laranja (plataformas que caem)

  const plat = (nome, x, y, n, cor = COR_PLAT) => criarPlataforma(nome, X(x), y, n, cor);
  const moeda = (nome, x, y) => criarMoeda(nome, X(x), y);
  const chave = (nome, x, y) => criarChave(nome, X(x), y);
  const caixa = (nome, x, y) => criarCaixa(nome, X(x), y);

  // ---------- Plataformas Fixas do Nível 2 ----------
  const chao = new THREE.Group();
  chao.name = 'Ground';
  mundo.add(chao);

  // Setor 1
  const platInicio = await plat('PlatInicio', -18.0, -2.5, 4);
  const platZ1Degrau = await plat('PlatZ1Degrau', -14.2, -1.0, 3);
  const platZ1Baixo = await plat('PlatZ1Baixo', -11.2, 0.5, 3);
  const platZ1Topo = await plat('PlatZ1Topo', -8.4, 2.0, 3);

  // Setor 2
  const platZ2Centro = await plat('PlatZ2Centro', -2.6, -1.0, 4);
  const platZ2Degrau = await plat('PlatZ2Degrau', -1.4, 0.7, 3, COR_FRAGIL);
  const platZ2Topo = await plat('PlatZ2Topo', 1.2, 2.3, 3);
  const platZ2MeioDir = await plat('PlatZ2MeioDir', 6.4, 0.4, 3);

  // Setor 3
  const platZ3Baixo = await plat('PlatZ3Baixo', 11.4, -1.5, 4);
  const platZ3Degrau = await plat('PlatZ3Degrau', 13.6, 0.2, 3, COR_FRAGIL);
  const platZ3Topo = await plat('PlatZ3Topo', 16.0, 1.8, 3);

  // Setor 4
  const platZ4Meio = await plat('PlatZ4Meio', 20.6, -0.5, 3);
  const platZ4Extra = await plat('PlatZ4Extra', 23.6, -1.2, 4);
  const platDescanso = await plat('PlatDescanso', 29.6, -2.2, 4); // zona de descanso

  // Setor 5: subida final, chave alta e travessia sobre o fosso
  const platZ5a = await plat('PlatZ5a', 33.8, -1.2, 3, COR_FRAGIL);
  const platZ5b = await plat('PlatZ5b', 36.8, 0.3, 3);
  const platZ5c = await plat('PlatZ5c', 39.8, 1.8, 3);
  const platZ5d = await plat('PlatZ5d', 43.0, 0.3, 3, COR_FRAGIL);
  const platZ5Alta = await plat('PlatZ5Alta', 46.5, 2.0, 2);
  const platSaida = await plat('PlatSaida', 51.0, -2.2, 4);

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
    platDescanso,
    platZ5a,
    platZ5b,
    platZ5c,
    platZ5d,
    platZ5Alta,
    platSaida
  );

  for (const plataforma of chao.children) {
    adicionarBoxCollider(fisica, plataforma);
  }
 
  // ---------- Plataformas Móveis (afastadas das fixas para não as atravessarem) ----------
  const platElevador1 = await plat('PlatElevador1', -6.0, -1.0, 2);
  addKinematicRigidbody(fisica, platElevador1);
  adicionarBoxCollider(fisica, platElevador1);
  mundo.add(platElevador1);
  const patrulhaElevador1 = new Patrulha(
    platElevador1,
    { x: X(-6.0), y: -2.3 },
    { x: X(-6.0), y: 1.4 },
    1.25,
    'y'
  );

  const platPonte1 = await plat('PlatPonte1', 2.4, -1.5, 2);
  addKinematicRigidbody(fisica, platPonte1);
  adicionarBoxCollider(fisica, platPonte1);
  mundo.add(platPonte1);
  const patrulhaPonte1 = new Patrulha(
    platPonte1,
    { x: X(1.2), y: -1.5 },
    { x: X(4.2), y: -1.5 },
    1.35,
    'x'
  );

  const platElevador2 = await plat('PlatElevador2', 8.6, -0.9, 2);
  addKinematicRigidbody(fisica, platElevador2);
  adicionarBoxCollider(fisica, platElevador2);
  mundo.add(platElevador2);
  const patrulhaElevador2 = new Patrulha(
    platElevador2,
    { x: X(8.6), y: -2.2 },
    { x: X(8.6), y: 0.8 },
    1.2,
    'y'
  );

  const platPonte2 = await plat('PlatPonte2', 17.4, -1.3, 2);
  addKinematicRigidbody(fisica, platPonte2);
  adicionarBoxCollider(fisica, platPonte2);
  mundo.add(platPonte2);
  const patrulhaPonte2 = new Patrulha(
    platPonte2,
    { x: X(16.4), y: -1.3 },
    { x: X(18.4), y: -1.3 },
    1.35,
    'x'
  );

  // Ponte antes da plataforma de saída
  const platPonte4 = await plat('PlatPonte4', 45.8, -0.2, 2);
  addKinematicRigidbody(fisica, platPonte4);
  adicionarBoxCollider(fisica, platPonte4);
  mundo.add(platPonte4);
  const patrulhaPonte4 = new Patrulha(
    platPonte4,
    { x: X(45.8), y: -0.2 },
    { x: X(47.6), y: -0.2 },
    1.2,
    'x'
  );

  // ---------- 7 Chaves ----------
  const chave1 = await chave('Chave1', -8.4, 2.95);
  const chave2 = await chave('Chave2', 1.2, 3.25);
  const chave3 = await chave('Chave3', 6.4, 1.35);
  const chave4 = await chave('Chave4', 16.0, 2.75);
  const chave5 = await chave('Chave5', 20.6, 0.45);
  const chave6 = await chave('Chave6', 39.8, 2.75);
  const chave7 = await chave('Chave7', 46.5, 2.95);
  const chaves = [chave1, chave2, chave3, chave4, chave5, chave6, chave7];
  mundo.add(...chaves);

  for (const c of chaves) {
    adicionarCircleCollider(fisica, c, true);
  }

  // ---------- Moedas e Caixas de Power-up ----------
  const moedas = [
    await moeda('Moeda1', -11.2, 1.45),
    await moeda('Moeda2', 2.4, -0.5),
    await moeda('Moeda3', 11.4, -0.5),
    await moeda('Moeda4', 23.6, -0.2),
    await moeda('Moeda5', 27.8, -0.2),
    await moeda('Moeda6', 33.8, -0.3),
    await moeda('Moeda7', 43.0, 1.2),
    await moeda('Moeda8', 50.2, -1.2),
  ];
  mundo.add(...moedas);
  for (const m of moedas) {
    adicionarCircleCollider(fisica, m, true);
  }

  const caixa1 = await caixa('Caixa1', -14.2, 0.05);
  const caixa2 = await caixa('Caixa2', 10.0, -0.5);
  const caixa3 = await caixa('Caixa3', 36.8, 1.3);
  const caixas = [caixa1, caixa2, caixa3];
  mundo.add(...caixas);
  for (const c of caixas) {
    adicionarCircleCollider(fisica, c, true);
  }

  // ---------- Portal Final (assente na PlatSaida) ----------
  const portalFinal = await criarPortal('PortalFinal', X(51.7), -1.05);
  mundo.add(portalFinal);
  adicionarBoxCollider(fisica, portalFinal, 0.75, 0.85, 0, 0.05);
  portalFinal.userData.collider.setSensor(true);

  // ---------- Player ----------
  const player = await criarSprite('assets/Sprites/Player/Idle (1).png', 1.05);
  player.name = 'Player';
  player.userData.tag = 'player';
  player.position.set(X(-18.0), -1.3, 2);
  scene.add(player);

  adicionarRigidbody(fisica, player);
  adicionarBoxCollider(fisica, player, 0.65, 0.85, 0, 0);

  const playerAnimator = new Animator(player, await playerController());
    // Plataformas frágeis: caem depois de o jogador pisar e reaparecem
  const fragilidades = [platZ2Degrau, platZ3Degrau, platZ5a, platZ5d].map(
    (p) => new PlataformaFragil(p, player)
  );

  const limit = await createLimit(fisica, 0, -9, 230);
  mundo.add(limit);

  // ---------- Inimigos em Patrulha ----------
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

  await adicionarAranha('SpiderN2_1', -2.6, -0.2, -4.1, -1.1, 2.1);
  await adicionarAranha('SpiderN2_2', 11.4, -0.6, 10.0, 12.8, 2.3);
  await adicionarAranha('SpiderN2_3', 20.6, 0.4, 19.3, 21.9, 2.2);
  await adicionarAranha('SpiderN2_4', 23.6, -0.3, 22.1, 25.1, 2.4);
  await adicionarAranha('SpiderN2_5', 36.8, 1.1, 35.8, 37.8, 2.5);

  const morcegos = [];
  const patrulhasMorcegos = [];

  async function adicionarMorcego(nome, x, y, xMin, xMax, velocidade) {
    const cx = X(x);
    const bat = await criarInimigo(nome, 'Bat', cx, y);
    addKinematicRigidbody(fisica, bat);
    adicionarBoxCollider(fisica, bat, 0.75, 0.65);
    mundo.add(bat);
    morcegos.push(bat);
    patrulhasMorcegos.push(
      new Patrulha(
        bat,
        { x: cx + (xMin - x), y },
        { x: cx + (xMax - x), y },
        velocidade,
        'x'
      )
    );
  }

  // Morcegos em zonas livres, acima das plataformas
  await adicionarMorcego('BatN2_1', -4.5, 3.4, -7.0, -2.0, 2.5);
  await adicionarMorcego('BatN2_2', 5.8, 3.2, 3.6, 8.0, 2.4);
  await adicionarMorcego('BatN2_3', 11.3, 2.1, 9.8, 12.8, 2.6);
  await adicionarMorcego('BatN2_4', 34.0, 2.4, 32.4, 35.4, 2.6);

  // ---------- Scripts ----------
  const playerScript = new Player(player);
  playerScript.totalKeys = chaves.length;
  playerScript.portalRef = portalFinal;
  playerScript.nextLevelUrl = 'vitoria.html';
  // Checkpoints usados nas quedas no vazio (x, y de respawn), ordenados por x
  playerScript.checkpoints = [
    { x: X(-8.4), y: 3.2 },
    { x: X(16.0), y: 3.0 },
    { x: X(29.6), y: -1.0 },
    { x: X(39.8), y: 3.0 },
  ];
  playerScript.lifeImages = [
    ...document.querySelectorAll('#lives img, .lives img, #hud-lives img, #hud img[src*="Heart"]'),
  ];

  const cameraScript = new MainCamera(camera, scene);
  cameraScript.minX = X(-14.5);
  cameraScript.maxX = X(48.0);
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
    ...fragilidades,
    patrulhaElevador1,
    patrulhaPonte1,
    patrulhaElevador2,
    patrulhaPonte2,
    patrulhaPonte4,
    ...patrulhasAranhas,
    ...patrulhasMorcegos,
    ...aranhas.map((s) => s.userData.animator),
    ...morcegos.map((b) => b.userData.animator),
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