import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';

// Para cada collider, guarda o objeto Three.js ao qual pertence
const objectsByCollider = new Map();

function registerCollider(physics, object, collider) {
  object.userData.collider = collider;
  object.userData.physics = physics;
  objectsByCollider.set(collider.handle, object);
}

// Adiciona um Rigidbody ao objeto
export function adicionarRigidbody(physics, object, mass = 1) {
  const desc = RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(object.position.x, object.position.y)
    .setAdditionalMass(mass);
  const body = physics.createRigidBody(desc);
  object.userData.rigidBody = body;
  return body;
}

// Adiciona um Rigidbody cinemático ao objeto: não é afetado pela gravidade
// nem pelas colisões; é o script do objeto que o movimenta
export function addKinematicRigidbody(physics, object) {
  const desc = RAPIER.RigidBodyDesc.kinematicPositionBased()
    .setTranslation(object.position.x, object.position.y);
  const body = physics.createRigidBody(desc);
  object.userData.rigidBody = body;
  return body;
}

// Adiciona um Box Collider ao objeto
export function adicionarBoxCollider(physics, object, fitX = 1, fitY = 1, offsetX = 0, offsetY = 0) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const dx = size.x * offsetX;
  const dy = size.y * offsetY;

  const desc = RAPIER.ColliderDesc.cuboid(
    (size.x / 2) * fitX,
    (size.y / 2) * fitY
  ).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

  const body = object.userData.rigidBody;
  let collider;
  if (body) {
    desc.setTranslation(dx, dy);
    collider = physics.createCollider(desc, body);
  } else {
    desc.setTranslation(center.x + dx, center.y + dy);
    collider = physics.createCollider(desc);
  }
  registerCollider(physics, object, collider);
  return collider;
}

export function adicionarCircleCollider(physics, object, isTrigger = true) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const desc = RAPIER.ColliderDesc.ball(size.x / 2)
    .setTranslation(center.x, center.y)
    .setSensor(isTrigger)
    .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

  const collider = physics.createCollider(desc);
  registerCollider(physics, object, collider);
  return collider;
}

// Lê os eventos de colisão e notifica os scripts dos objetos envolvidos
export function gerirColisoes(physics, events) {
  events.drainCollisionEvents((handle1, handle2, started) => {
    if (!started) return; // apenas o início do toque nos interessa
    const collider1 = physics.getCollider(handle1);
    const collider2 = physics.getCollider(handle2);
    const object1 = objectsByCollider.get(handle1);
    const object2 = objectsByCollider.get(handle2);

    if (!collider1 || !collider2 || !object1 || !object2) return;

    if (collider1.isSensor() || collider2.isSensor()) {
      object1.userData.script?.onTriggerEnter?.(object2);
      object2.userData.script?.onTriggerEnter?.(object1);
    } else {
      object1.userData.script?.onCollisionEnter?.(object2);
      object2.userData.script?.onCollisionEnter?.(object1);
    }
  });
}

// Raycast: dispara um raio a partir de uma posição (origin), numa direção,
// até uma distância máxima. Devolve o primeiro objeto com collider que o raio
// encontrar (ou null, se não encontrar nenhum)
export function raycast(physics, origin, direction, distance) {
  const ray = new RAPIER.Ray({ x: origin.x, y: origin.y }, { x: direction.x, y: direction.y });
  const hit = physics.castRay(ray, distance, true);
  if (!hit) return null;
  return objectsByCollider.get(hit.collider.handle) ?? null;
}

// Destroi um objeto: remove o collider e o Rigidbody da física e o objeto da cena
export function destruirObjeto(object) {
  const collider = object.userData.collider;
  if (collider) {
    objectsByCollider.delete(collider.handle);
    object.userData.physics.removeCollider(collider, false);
    object.userData.collider = null;
  }
  const body = object.userData.rigidBody;
  if (body) {
    object.userData.physics.removeRigidBody(body);
    object.userData.rigidBody = null;
  }
  object.removeFromParent();
}

// Copia posição/rotação da física para o Three.js
export function sincronizarFisica(scene) {
  scene.traverse((object) => {
    const body = object.userData.rigidBody;
    if (body) {
      const pos = body.translation();
      object.position.x = pos.x;
      object.position.y = pos.y;
      object.rotation.z = body.rotation();
    }
  });
}
