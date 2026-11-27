// O desktop interativo do site, sem DOM: as mesmas regras do controlador do
// Kubik (kubik/src/kwin/controller.ts), com uma tela e janelas de mentira.
// A árvore, as zonas de soltar e a navegação são o código do programa
// (core.js). Quem desenha é o demo.js. Testado em kubik/test/site-desktop.test.ts.

import { Tree, dropZone, neighbor, OPPOSITE, inset } from "./core.js";

export const TAB_HEIGHT = 32;
export const MAX_WINDOWS = 8;
export const HOLD_TO_STACK_MS = 800;
export const HOLD_TOLERANCE = 12;

export class Desktop {
  /** @param area a área útil da tela (sem o painel). */
  constructor(area, gap = 8) {
    this.area = area;
    this.gaps = { inner: gap, outer: gap };
    this.tree = new Tree(TAB_HEIGHT);
    /** id → { id, app, floating: Rect|null, userFloat } */
    this.windows = new Map();
    this.enabled = true;
    this.monocle = false;
    /** Ids em ordem de foco, a mais recente primeiro. */
    this.history = [];
    this.seq = 0;
  }

  get focused() {
    return this.history[0] ?? null;
  }

  focus(id) {
    if (!this.windows.has(id)) return;
    this.history = [id, ...this.history.filter((x) => x !== id)];
    this.tree.setActive(id);
  }

  /** Abre uma janela: ela divide sempre uma das maiores (no empate, a focada). */
  open(app) {
    if (this.windows.size >= MAX_WINDOWS) return null;
    const id = `w${++this.seq}`;
    const w = { id, app, floating: null, userFloat: false };
    this.windows.set(id, w);
    if (this.enabled) this.tree.insert(id, this.splitTarget(), this.area, this.gaps);
    else w.floating = this.cascade(this.seq);
    this.focus(id);
    return id;
  }

  close(id) {
    if (!this.windows.has(id)) return;
    const rest = this.tree.stackOf(id).filter((x) => x !== id);
    this.tree.remove(id);
    this.windows.delete(id);
    this.history = this.history.filter((x) => x !== id);
    // Fechou uma aba: o foco fica na pilha.
    if (rest.length) this.focus(this.tree.activeOf(rest[0]));
    else if (this.focused) this.focus(this.focused);
  }

  splitTarget() {
    const sizes = [...this.tree.layout(this.area, this.gaps)].map(([id, r]) => [id, r.width * r.height]);
    if (!sizes.length) return null;
    const biggest = Math.max(...sizes.map(([, a]) => a));
    const largest = sizes.filter(([, a]) => a >= biggest * 0.98).map(([id]) => id);
    return this.history.find((f) => largest.includes(f)) ?? largest[0];
  }

  /** Onde fica uma janela flutuante nova (ou com o tiling desligado). */
  cascade(n) {
    const width = Math.round(this.area.width * 0.52);
    const height = Math.round(this.area.height * 0.56);
    const step = (n - 1) % 6;
    return {
      x: this.area.x + Math.round(this.area.width * 0.06) + step * Math.round(this.area.width * 0.07),
      y: this.area.y + Math.round(this.area.height * 0.06) + step * Math.round(this.area.height * 0.06),
      width,
      height,
    };
  }

  /** Tudo o que se desenha: id → { rect, visible, floating }, e as barras de abas. */
  view() {
    const windows = new Map();
    const full = inset(this.area, this.gaps.outer);
    const layout = this.tree.layout(this.area, this.gaps);
    const top = this.history.find((id) => this.tree.has(id)) ?? null;
    for (const w of this.windows.values()) {
      if (this.tree.has(w.id)) {
        const rect = this.monocle ? full : layout.get(w.id);
        const visible = this.monocle ? w.id === top : this.tree.activeOf(w.id) === w.id;
        windows.set(w.id, { rect, visible, floating: false });
      } else {
        windows.set(w.id, { rect: w.floating, visible: true, floating: true });
      }
    }
    return { windows, tabs: this.monocle ? [] : this.tree.stacks(this.area, this.gaps) };
  }

  candidates(filter) {
    const { windows } = this.view();
    const rank = (id) => {
      const i = this.history.indexOf(id);
      return i < 0 ? Number.MAX_SAFE_INTEGER : i;
    };
    return [...windows]
      .filter(([id, v]) => v.visible && filter(id))
      .map(([id, v]) => ({ id, rect: v.rect }))
      .sort((a, b) => rank(a.id) - rank(b.id));
  }

  /** Meta+setas. */
  focusDirection(dir) {
    const id = this.focused;
    if (!id) return false;
    if (this.monocle && this.tree.has(id) && (dir === "left" || dir === "right")) {
      const ids = this.tree.ids();
      if (ids.length > 1) {
        this.focus(ids[(ids.indexOf(id) + (dir === "right" ? 1 : -1) + ids.length) % ids.length]);
        return true;
      }
    }
    const next = neighbor(this.view().windows.get(id).rect, this.candidates((c) => c !== id), dir);
    if (next) this.focus(next);
    return !!next;
  }

  /** Meta+Shift+setas: troca com a vizinha; saindo de uma pilha, vai para o lado dela. */
  moveDirection(dir) {
    const id = this.focused;
    if (!id || !this.enabled || !this.tree.has(id) || this.monocle) return false;
    const own = new Set(this.tree.stackOf(id));
    const from = this.tree.tileRect(id, this.area, this.gaps);
    const next = neighbor(from, this.candidates((c) => this.tree.has(c) && !own.has(c)), dir);
    if (!next) return false;
    if (own.size === 1) this.tree.swap(id, next);
    else {
      this.tree.remove(id);
      this.tree.insertBeside(id, next, OPPOSITE[dir], this.area, this.gaps);
    }
    this.focus(id);
    return true;
  }

  /** Meta+Alt+setas: a divisa anda 5% da tela na direção da seta. */
  resizeDirection(dir) {
    const id = this.focused;
    if (!id || !this.enabled || this.monocle || !this.tree.has(id)) return false;
    const horizontal = dir === "left" || dir === "right";
    const step = Math.round((horizontal ? this.area.width : this.area.height) * 0.05);
    const delta = dir === "right" || dir === "down" ? step : -step;
    return this.tree.nudge(id, horizontal ? "horizontal" : "vertical", delta, this.area, this.gaps);
  }

  rotate() {
    return !!this.focused && this.enabled && !this.monocle && this.tree.rotate(this.focused);
  }

  toggleMonocle() {
    if (!this.focused || !this.enabled || !this.tree.has(this.focused)) return false;
    this.monocle = !this.monocle;
    return true;
  }

  toggleFloat() {
    const w = this.windows.get(this.focused);
    if (!w || !this.enabled) return false;
    if (this.tree.has(w.id)) {
      const r = this.cascade(2);
      this.tree.remove(w.id);
      w.userFloat = true;
      w.floating = r;
    } else {
      w.userFloat = false;
      w.floating = null;
      this.tree.insert(w.id, this.splitTarget(), this.area, this.gaps);
    }
    this.focus(w.id);
    return true;
  }

  /** Meta+Y. */
  toggleTiling() {
    this.enabled = !this.enabled;
    this.monocle = false;
    if (!this.enabled) {
      let n = 0;
      for (const w of this.windows.values()) w.floating ??= this.cascade(++n);
      this.tree = new Tree(TAB_HEIGHT);
    } else {
      for (const w of this.windows.values()) {
        if (w.userFloat) continue;
        w.floating = null;
        this.tree.insert(w.id, this.splitTarget(), this.area, this.gaps);
      }
      if (this.focused) this.focus(this.focused);
    }
    return true;
  }

  /** Meta+Ctrl+Tab. */
  cycleTab(delta = 1) {
    const id = this.focused;
    const members = id ? this.tree.stackOf(id) : [];
    if (members.length < 2) return false;
    this.focus(members[(members.indexOf(id) + delta + members.length) % members.length]);
    return true;
  }

  /** O × da aba: sai da pilha e volta ao tiling normal. */
  unstack(id) {
    const rest = this.tree.stackOf(id).filter((x) => x !== id);
    if (!rest.length) return false;
    this.tree.remove(id);
    this.tree.insert(id, this.tree.activeOf(rest[0]), this.area, this.gaps);
    this.focus(id);
    return true;
  }

  /**
   * O que acontece se a janela `id` for solta com o cursor em `p`
   * (`held`: id da janela sobre a qual ficou parada por 800 ms), ou null.
   * Devolve { target, zone, rect, ghost } para a prévia.
   */
  dropTarget(id, p, held = null) {
    if (!this.tree.has(id) || this.monocle) return null;
    const target = this.tree.idAt(p, this.area, this.gaps);
    if (target === null || target === id) return null;
    const stacked = this.tree.stackOf(target).length > 1;
    // A barra de abas de uma pilha empilha na hora; segurar empilha em qualquer lugar.
    const zone =
      held === target ? "stack" : dropZone(this.tree.tileRect(target, this.area, this.gaps), p, stacked ? TAB_HEIGHT : 0);
    if (zone === "swap") {
      const layout = this.tree.layout(this.area, this.gaps);
      return { target, zone, rect: layout.get(target), ghost: layout.get(id) };
    }
    const sim = this.tree.clone();
    sim.remove(id);
    if (zone === "stack") sim.stack(id, target);
    else sim.insertBeside(id, target, zone, this.area, this.gaps);
    const rect = zone === "stack" ? sim.tileRect(id, this.area, this.gaps) : sim.layout(this.area, this.gaps).get(id);
    return { target, zone, rect, ghost: null };
  }

  /** Solta a janela. Devolve a zona aplicada, ou null (volta ao lugar). */
  drop(id, p, held = null) {
    const d = this.dropTarget(id, p, held);
    if (!d) return null;
    if (d.zone === "swap") this.tree.swap(id, d.target);
    else {
      this.tree.remove(id);
      if (d.zone === "stack") this.tree.stack(id, d.target);
      else this.tree.insertBeside(id, d.target, d.zone, this.area, this.gaps);
    }
    this.focus(id);
    return d.zone;
  }

  /** Arrastar a borda: as divisas acompanham o retângulo desejado. */
  resizeTo(id, desired) {
    if (this.tree.has(id) && !this.monocle) this.tree.resizeTo(id, desired, this.area, this.gaps);
  }

  setGap(gap) {
    this.gaps = { inner: gap, outer: gap };
  }
}
