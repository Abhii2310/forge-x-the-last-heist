/**
 * A canvas texture to paint on. Browsers keep 2D canvases in graphics memory, and WebGL then
 * holds a second copy; phones run out and lose the whole picture. With `spare` the painted
 * original stays in ordinary memory instead.
 */
export function surface(textures, key, w, h, spare) {
  return textures.addCanvas(key, sheet(w, h, spare));
}

export function sheet(w, h, spare) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  canvas.getContext('2d', { willReadFrequently: spare }); // the first call decides where it lives
  return canvas;
}
