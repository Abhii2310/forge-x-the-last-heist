import { surface } from './surface.js';

const PAGE = 2048;

/** Packs painted frames into shared pages so the GPU rarely switches texture. */
export class Atlas {
  pages = [];
  frames = new Map();

  constructor(scene, name, spare = false) {
    this.scene = scene;
    this.spare = spare;
    this.name = name;
  }

  #page() {
    const key = `${this.name}-${this.pages.length}`;
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    const tex = surface(this.scene.textures, key, PAGE, PAGE, this.spare);
    const page = { key, tex, x: 0, y: 0, row: 0 };
    this.pages.push(page);
    return page;
  }

  /**
   * Paint one frame. Sizes are world units; (ox, oy) is where the drawing
   * origin sits inside the frame, which also becomes the sprite's origin.
   */
  add(id, w, h, ox, oy, scale, draw) {
    const pw = Math.ceil(w * scale);
    const ph = Math.ceil(h * scale);
    let page = this.pages.at(-1) ?? this.#page();
    if (page.x + pw > PAGE) {
      page.x = 0;
      page.y += page.row + 2;
      page.row = 0;
    }
    if (page.y + ph > PAGE) page = this.#page();
    const c = page.tex.context;
    c.save();
    c.beginPath();
    c.rect(page.x, page.y, pw, ph);
    c.clip();
    c.translate(page.x, page.y);
    c.scale(scale, scale);
    c.translate(ox, oy);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    draw(c);
    c.restore();
    page.tex.add(id, 0, page.x, page.y, pw, ph);
    this.frames.set(id, { key: page.key, scale, ox: ox / w, oy: oy / h });
    page.x += pw + 2;
    page.row = Math.max(page.row, ph);
  }

  upload() {
    for (const p of this.pages) p.tex.refresh();
  }

  image(id, x, y) {
    const f = this.frames.get(id);
    return this.scene.add.image(x, y, f.key, id).setOrigin(f.ox, f.oy).setScale(1 / f.scale);
  }

  swap(image, id) {
    image.setTexture(this.frames.get(id).key, id);
  }
}
