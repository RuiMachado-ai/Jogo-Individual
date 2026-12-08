import * as THREE from 'three';

const loader = new THREE.TextureLoader();

export async function criarSprite(caminho, escala = 1) {
  try {
    const texture = await loader.loadAsync(caminho);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;

    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
    });
    const sprite = new THREE.Sprite(material);

    const w = texture.image?.width || 18;
    const h = texture.image?.height || 18;
    const maiorLado = Math.max(w, h, 1);
    const escalaBase = (1 / maiorLado) * escala;

    sprite.scale.set(w * escalaBase, h * escalaBase, 1);
    return sprite;
  } catch (err) {
    console.warn('⚠️ Sprite não encontrado, a usar fallback:', caminho);
    const material = new THREE.SpriteMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(escala, escala, 1);
    return sprite;
  }
}