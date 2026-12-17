export class Emitter {
  #map = new Map();
  on(type, fn) {
    if (!this.#map.has(type)) this.#map.set(type, new Set());
    this.#map.get(type).add(fn);
    return () => this.#map.get(type)?.delete(fn);
  }
  emit(type, ...data) {
    this.#map.get(type)?.forEach((fn) => fn(...data));
  }
  clear() {
    this.#map.clear();
  }
}
