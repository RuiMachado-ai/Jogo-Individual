export class Animator {
  currentState = '';
  parameters = {};
  #controller;
  #image = 0;
  #time = 0;

  constructor(object, controller) {
    this.object = object;
    this.object.userData.animator = this;
    this.#controller = controller;
    this.parameters = { ...(controller?.parameters ?? {}) };

    const stateNames = Object.keys(controller?.states ?? {});
    const initial =
      controller?.initialState && controller.states?.[controller.initialState]
        ? controller.initialState
        : stateNames[0];

    if (initial) {
      this.#changeState(initial);
    }
  }

  setFloat(name, value) {
    this.parameters[name] = value;
  }

  setBool(name, value) {
    this.parameters[name] = value;
  }

  update(dt = 0) {
    if (!this.#controller || !this.currentState) return;

    for (const transition of this.#controller.transitions ?? []) {
      const fromMatches = transition.from === '*' || transition.from === this.currentState;
      if (fromMatches && transition.to !== this.currentState && this.#check(transition)) {
        this.#changeState(transition.to);
        break;
      }
    }

    const clip = this.#getClip(this.currentState);
    if (!clip || !Array.isArray(clip.images) || clip.images.length === 0) return;

    const fps = clip.imagesPerSecond || 8;
    const shouldLoop = clip.loop ?? this.#controller.states[this.currentState]?.loop ?? true;

    this.#time += dt;
    while (this.#time >= 1 / fps) {
      this.#time -= 1 / fps;
      this.#image++;
      if (this.#image >= clip.images.length) {
        this.#image = shouldLoop ? 0 : clip.images.length - 1;
      }
    }

    this.object.material.map = clip.images[this.#image];
    this.object.material.needsUpdate = true;
  }

  #getClip(stateName) {
    const state = this.#controller?.states?.[stateName];
    if (!state) return null;
    return state.animation ?? state;
  }

  #check(transition) {
    if (typeof transition.condition === 'function') {
      return Boolean(transition.condition(this.parameters));
    }
    const value = this.parameters[transition.parameter];
    if (transition.condition === 'greater') return value > transition.value;
    if (transition.condition === 'less') return value < transition.value;
    if (transition.condition === 'equals') return value === transition.value;
    return false;
  }

  #changeState(name) {
    const clip = this.#getClip(name);
    if (!clip || !Array.isArray(clip.images) || clip.images.length === 0) return;

    this.currentState = name;
    this.#image = 0;
    this.#time = 0;
    this.object.material.map = clip.images[0];
    this.object.material.needsUpdate = true;
  }
}