// Desenha o desktop interativo (desktop.js) e liga mouse, toque e teclado.
// Só DOM: o que cada gesto faz está no desktop.js.

import { Desktop, HOLD_TO_STACK_MS, HOLD_TOLERANCE } from "./desktop.js";

// As curvas oferecidas pelo Kubik (QEasingCurve), em cubic-bezier.
export const CURVES = {
  Linear: "linear",
  OutQuad: "cubic-bezier(0.5, 1, 0.89, 1)",
  OutCubic: "cubic-bezier(0.33, 1, 0.68, 1)",
  OutQuart: "cubic-bezier(0.25, 1, 0.5, 1)",
  OutQuint: "cubic-bezier(0.22, 1, 0.36, 1)",
  OutExpo: "cubic-bezier(0.16, 1, 0.3, 1)",
  OutCirc: "cubic-bezier(0, 0.55, 0.45, 1)",
  OutBack: "cubic-bezier(0.34, 1.56, 0.64, 1)",
  InOutCubic: "cubic-bezier(0.65, 0, 0.35, 1)",
};

const PANEL = 44;
const SIZES = { wide: { width: 1200, height: 750 }, narrow: { width: 600, height: 760 } };
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

const ICONS = {
  terminal: '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" rx="3" fill="#31363b"/><path d="m6 8 4 4-4 4M12 16h6" fill="none" stroke="#fcfcfc" stroke-width="2"/></svg>',
  files: '<svg viewBox="0 0 24 24"><path d="M3 5h6l2 2h10v12H3z" fill="#1d6fa8"/><path d="M3 9h18v10H3z" fill="#3daee9"/></svg>',
  editor: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2a7fd4"/><path d="m7 17 2-6 7-6 3 3-7 7z" fill="#fff"/></svg>',
  browser: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#1d99f3"/><path d="M2 12h20M12 2c5 5 5 15 0 20M12 2c-5 5-5 15 0 20" fill="none" stroke="#fff" stroke-width="1.4"/></svg>',
  monitor: '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" rx="3" fill="#31363b"/><path d="M4 14h4l2-7 4 11 2-6h4" fill="none" stroke="#2ecc71" stroke-width="2"/></svg>',
};

const lines = (rows) => `<pre>${rows.join("\n")}</pre>`;
const APPS = {
  terminal: {
    title: "~ : bash — Konsole",
    body: lines([
      '<b class="p">you@plasma</b>:<b class="d">~/Projects</b>$ git log --oneline',
      '<i class="o">e6a407e</i> Unchecking a screen turns its tiling off',
      '<i class="o">2435d54</i> Flatpak menus stay on top',
      '<i class="o">d212a8c</i> Menus above the border and tab bar',
      '<i class="o">8ccd410</i> Ask to restart the panel after updating',
      '<i class="o">3b134eb</i> Tray icon comes back at login',
      '<b class="p">you@plasma</b>:<b class="d">~/Projects</b>$ <span class="cur"> </span>',
    ]),
  },
  files: {
    title: "Home — Dolphin",
    body: `<div class="files">${["Desktop", "Documents", "Downloads", "Music", "Pictures", "Projects", "Videos"]
      .map((n) => `<span>${ICONS.files}${n}</span>`)
      .join("")}</div>`,
  },
  editor: {
    title: "zones.ts — Kate",
    body: lines([
      '<i class="k">export function</i> <i class="f">dropZone</i>(r, p) {',
      '  <i class="k">const</i> fx = (p.x - r.x) / r.width;',
      '  <i class="k">const</i> fy = (p.y - r.y) / r.height;',
      '  <i class="c">// the middle third swaps the two windows</i>',
      '  <i class="k">if</i> (fx &gt; 1/3 &amp;&amp; fx &lt; 2/3 &amp;&amp;',
      '      fy &gt; 1/3 &amp;&amp; fy &lt; 2/3) <i class="k">return</i> <i class="s">"swap"</i>;',
      '  <i class="c">// otherwise the nearest edge splits it</i>',
      '  <i class="k">return</i> <i class="f">nearestEdge</i>(fx, fy);',
      "}",
    ]),
  },
  browser: {
    title: "Kubik — Falkon",
    body: '<div class="web"><div class="url">dionatansimioni.github.io/kubik</div><i class="h"></i><i></i><i></i><i class="short"></i><div class="cols"><b></b><b></b></div></div>',
  },
  monitor: {
    title: "htop — Konsole",
    body: lines([
      '  <i class="f">CPU</i>[<i class="p">||||||||</i>             <i class="c">31.4%</i>]',
      '  <i class="f">Mem</i>[<i class="p">|||||||||||</i>     <i class="c">3.1G/15G</i>]',
      "",
      '<span class="bar">  PID USER   CPU%  Command          </span>',
      "  812 you     4.1  kwin_wayland",
      " 1033 you     1.9  plasmashell",
      " 2290 you     0.7  konsole",
      " 2410 you     0.3  dolphin",
    ]),
  },
};

const STRINGS = {
  en: { full: "Eight windows is enough for this demo. Close one first.", off: "Tiling is off: windows float.", on: "Tiling is on.", empty: "Open a window from the panel.", close: "Close", unstack: "Remove from stack" },
  pt: { full: "Oito janelas bastam para esta demonstração. Feche uma.", off: "Tiling desligado: as janelas flutuam.", on: "Tiling ligado.", empty: "Abra uma janela pelo painel.", close: "Fechar", unstack: "Tirar da pilha" },
};

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

export function mountDemo(root) {
  const $ = (s) => root.querySelector(s);
  const frame = $(".stage-frame");
  const stage = $(".stage");
  const layer = $(".layer");
  const preview = $(".drop:not(.ghost)");
  const ghost = $(".drop.ghost");
  const status = $(".demo-status");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const anim = { duration: 250, curve: "OutCubic" };
  const done = new Set();
  const nodes = new Map(); // id → elemento
  const bars = new Map(); // chave da pilha → elemento
  let size = SIZES.wide;
  let scale = 1;
  let borderTimer = 0;
  let drag = null;
  let intro = [];
  let statusKey = null;

  const areaOf = (s) => ({ x: 0, y: 0, width: s.width, height: s.height - PANEL });
  const desk = new Desktop(areaOf(size), 8);
  const t = (k) => STRINGS[document.documentElement.lang.startsWith("pt") ? "pt" : "en"][k];

  function say(key) {
    statusKey = key;
    status.textContent = key ? t(key) : "";
  }

  function mark(what) {
    done.add(what);
    root.querySelector(`[data-do="${what}"]`)?.classList.add("done");
  }

  function stopIntro() {
    intro.forEach(clearTimeout);
    intro = [];
  }

  // ---- desenho ----------------------------------------------------------------

  function place(e, r) {
    Object.assign(e.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` });
  }

  /** Onde o elemento está AGORA na tela (no meio de uma animação ou arrasto). */
  function visualRect(e) {
    const a = e.getBoundingClientRect();
    const s = layer.getBoundingClientRect();
    return { x: (a.x - s.x) / scale, y: (a.y - s.y) / scale, width: a.width / scale, height: a.height / scale };
  }

  /** Como o efeito do Kubik: já está no destino e desliza/escala desde onde estava. */
  function morph(e, from, to) {
    e.anim = e.animate(
      [
        { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})` },
        { transform: "none" },
      ],
      { duration: anim.duration, easing: CURVES[anim.curve] },
    );
  }

  function createWindow(id) {
    const w = desk.windows.get(id);
    const app = APPS[w.app];
    const e = el("div", `win app-${w.app}`);
    e.dataset.id = id;
    e.innerHTML = `<div class="tb">${ICONS[w.app]}<span class="title">${app.title}</span><button type="button" class="x" tabindex="-1">×</button></div><div class="body">${app.body}</div>${["l", "r", "t", "b"].map((s) => `<i class="rs ${s}" data-side="${s}"></i>`).join("")}`;
    layer.append(e);
    nodes.set(id, e);
    return e;
  }

  function render({ animate = true } = {}) {
    const { windows, tabs } = desk.view();
    const moving = animate && anim.duration > 0 && !reduced.matches;
    let moved = false;

    for (const [id, e] of nodes) {
      if (windows.has(id)) continue;
      nodes.delete(id);
      if (!animate) e.remove();
      else {
        e.style.pointerEvents = "none";
        e.animate([{ opacity: 1 }, { opacity: 0, transform: reduced.matches ? "none" : "scale(0.96)" }], { duration: 120, easing: EASE_OUT, fill: "forwards" }).onfinish = () => e.remove();
      }
    }

    for (const [id, v] of windows) {
      const fresh = !nodes.has(id);
      const e = fresh ? createWindow(id) : nodes.get(id);
      const from = !fresh && e.rect && !e.hidden_ ? visualRect(e) : null;
      const changed = !e.rect || ["x", "y", "width", "height"].some((k) => e.rect[k] !== v.rect[k]) || !!e.style.transform;
      e.rect = { ...v.rect };
      e.hidden_ = !v.visible;
      e.classList.toggle("hidden", !v.visible);
      e.classList.toggle("floating", v.floating);
      const rank = desk.history.indexOf(id);
      e.style.zIndex = v.floating ? 20 - rank : desk.monocle && v.visible ? 5 : 2;
      e.querySelector(".x").setAttribute("aria-label", t("close"));
      if (!changed) continue;
      e.anim?.cancel();
      e.style.transform = "";
      place(e, v.rect);
      if (fresh && animate) {
        e.animate([{ opacity: 0, transform: reduced.matches ? "none" : "scale(0.95)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: EASE_OUT });
        moved = true;
      } else if (from && moving) {
        morph(e, from, v.rect);
        moved = true;
      }
    }

    renderTabs(tabs);
    renderBorder(moved);
    root.querySelector("[data-act=tiling]").checked = desk.enabled;
    if (!desk.windows.size) say("empty");
    else if (statusKey === "empty") say(null);
  }

  function renderTabs(tabs) {
    const seen = new Set();
    for (const s of tabs) {
      const key = [...s.ids].sort().join(" ");
      seen.add(key);
      let bar = bars.get(key);
      if (!bar) {
        bar = el("div", "tabbar");
        bars.set(key, bar);
        layer.append(bar);
      }
      place(bar, s.bar);
      bar.replaceChildren(
        ...s.ids.map((id) => {
          const w = desk.windows.get(id);
          const tab = el("div", `tab${id === s.active ? " active" : ""}`);
          tab.dataset.id = id;
          tab.innerHTML = `${ICONS[w.app]}<span class="title">${APPS[w.app].title}</span><button type="button" class="out" tabindex="-1" aria-label="${t("unstack")}">×</button>`;
          return tab;
        }),
      );
    }
    for (const [key, bar] of bars) {
      if (seen.has(key)) continue;
      bar.remove();
      bars.delete(key);
    }
  }

  /** A borda de destaque some enquanto as janelas se movem e volta quando assentam. */
  function renderBorder(moved) {
    clearTimeout(borderTimer);
    for (const e of nodes.values()) e.classList.remove("focus");
    const show = () => nodes.get(desk.focused)?.classList.add("focus");
    for (const [id, e] of nodes) e.classList.toggle("active", id === desk.focused);
    if (moved) borderTimer = setTimeout(show, anim.duration + 50);
    else show();
  }

  // ---- ações ------------------------------------------------------------------

  function open(app) {
    const apps = Object.keys(APPS);
    const next = app ?? apps.find((a) => ![...desk.windows.values()].some((w) => w.app === a)) ?? apps[desk.seq % apps.length];
    if (desk.open(next) === null) return say("full");
    say(null);
    render();
  }

  const ACTIONS = {
    new: () => (open(), mark("open"), true),
    "focus-left": () => desk.focusDirection("left"),
    "focus-right": () => desk.focusDirection("right"),
    "focus-up": () => desk.focusDirection("up"),
    "focus-down": () => desk.focusDirection("down"),
    "move-left": () => desk.moveDirection("left"),
    "move-right": () => desk.moveDirection("right"),
    "move-up": () => desk.moveDirection("up"),
    "move-down": () => desk.moveDirection("down"),
    "resize-left": () => desk.resizeDirection("left"),
    "resize-right": () => desk.resizeDirection("right"),
    "resize-up": () => desk.resizeDirection("up"),
    "resize-down": () => desk.resizeDirection("down"),
    rotate: () => desk.rotate(),
    monocle: () => desk.toggleMonocle() && (mark("monocle"), true),
    float: () => desk.toggleFloat(),
    toggle: () => (desk.toggleTiling(), say(desk.enabled ? "on" : "off"), true),
    tab: () => desk.cycleTab(1),
    close: () => desk.focused && (desk.close(desk.focused), true),
  };

  function run(name) {
    stopIntro();
    if (ACTIONS[name]() && name !== "new") render();
  }

  // ---- mouse e toque ----------------------------------------------------------

  const point = (ev) => {
    const s = layer.getBoundingClientRect();
    return { x: (ev.clientX - s.x) / scale, y: (ev.clientY - s.y) / scale };
  };

  function showPreview(d) {
    preview.classList.toggle("on", !!d);
    preview.classList.toggle("stack", d?.zone === "stack");
    ghost.classList.toggle("on", !!d?.ghost);
    if (d) place(preview, d.rect);
    if (d?.ghost) place(ghost, d.ghost);
  }

  /** Parada por 800 ms sobre a mesma janela: o drop passa a empilhar. */
  function trackHold(p) {
    const under = desk.dropTarget(drag.id, p)?.target ?? null;
    const h = drag.hold;
    if (h && h.target === under && Math.abs(p.x - h.x) <= HOLD_TOLERANCE && Math.abs(p.y - h.y) <= HOLD_TOLERANCE) return;
    clearTimeout(h?.timer);
    const hold = (drag.hold = { ...p, target: under, ready: null });
    if (under === null) return;
    hold.timer = setTimeout(() => {
      hold.ready = under;
      showPreview(desk.dropTarget(drag.id, p, under));
    }, HOLD_TO_STACK_MS);
  }

  layer.addEventListener("pointerdown", (ev) => {
    if (drag || ev.button !== 0) return;
    stopIntro();
    stage.focus({ preventScroll: true });
    const tab = ev.target.closest(".tab");
    if (tab) {
      if (ev.target.closest(".out")) desk.unstack(tab.dataset.id);
      else desk.focus(tab.dataset.id);
      return render();
    }
    const e = ev.target.closest(".win");
    if (!e) return;
    const id = e.dataset.id;
    if (ev.target.closest(".x")) {
      desk.close(id);
      return render();
    }
    const side = ev.target.dataset.side;
    const title = ev.target.closest(".tb");
    if (desk.focused !== id) {
      desk.focus(id);
      render();
    }
    if (!side && !title) return;
    ev.preventDefault();
    layer.setPointerCapture(ev.pointerId);
    drag = { id, e, side, pointer: ev.pointerId, start: point(ev), rect: { ...desk.view().windows.get(id).rect }, moved: false, hold: null };
  });

  layer.addEventListener("pointermove", (ev) => {
    if (!drag || ev.pointerId !== drag.pointer) return;
    const p = point(ev);
    const dx = p.x - drag.start.x;
    const dy = p.y - drag.start.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) * scale < 4) return;
      drag.moved = true;
      drag.e.anim?.cancel();
      drag.e.classList.add("dragging");
      root.classList.add("is-dragging");
    }
    const floating = !desk.tree.has(drag.id);
    const r = { ...drag.rect };
    if (drag.side) {
      if (drag.side === "r") r.width += dx;
      if (drag.side === "b") r.height += dy;
      if (drag.side === "l") (r.x += dx), (r.width -= dx);
      if (drag.side === "t") (r.y += dy), (r.height -= dy);
      if (floating) desk.windows.get(drag.id).floating = { ...r, width: Math.max(220, r.width), height: Math.max(140, r.height) };
      else desk.resizeTo(drag.id, r);
      mark("resize");
      return render({ animate: false });
    }
    // 1:1 com o ponteiro, sem easing: a janela é o dedo.
    drag.e.style.transform = `translate(${dx}px, ${dy}px)`;
    drag.dx = dx;
    drag.dy = dy;
    if (!floating) {
      trackHold(p);
      showPreview(desk.dropTarget(drag.id, p, drag.hold?.ready));
    }
  });

  function endDrag(ev, cancelled) {
    if (!drag || (ev && ev.pointerId !== drag.pointer)) return;
    const d = drag;
    drag = null;
    clearTimeout(d.hold?.timer);
    showPreview(null);
    root.classList.remove("is-dragging");
    if (layer.hasPointerCapture(d.pointer)) layer.releasePointerCapture(d.pointer);
    if (!d.moved) return;
    d.e.classList.remove("dragging");
    if (!d.side) {
      if (!desk.tree.has(d.id)) {
        if (!cancelled) {
          const f = desk.windows.get(d.id).floating;
          const y = Math.min(areaOf(size).height - 30, Math.max(0, d.rect.y + d.dy));
          const x = Math.min(size.width - 60, Math.max(60 - f.width, d.rect.x + d.dx));
          desk.windows.get(d.id).floating = { ...f, x, y };
          // Já está onde foi solta: não há o que animar.
          d.e.rect = null;
          d.e.style.transform = "";
          return render({ animate: false });
        }
      } else if (!cancelled) {
        const zone = desk.drop(d.id, point(ev), d.hold?.ready);
        if (zone) mark(zone === "swap" || zone === "stack" ? zone : "split");
      }
    }
    render();
  }

  layer.addEventListener("pointerup", (ev) => endDrag(ev, false));
  layer.addEventListener("pointercancel", (ev) => endDrag(ev, true));

  // ---- teclado (com o foco no desktop; sem Meta, que é do sistema) ------------

  const KEYS = { o: "rotate", m: "monocle", f: "float", y: "toggle", t: "tab", n: "new", x: "close" };

  stage.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && drag) return endDrag(null, true);
    if (ev.ctrlKey || ev.metaKey) return;
    let name = KEYS[ev.key.toLowerCase()];
    const arrow = /^Arrow(Left|Right|Up|Down)$/.exec(ev.key);
    if (arrow) name = `${ev.shiftKey ? "move" : ev.altKey ? "resize" : "focus"}-${arrow[1].toLowerCase()}`;
    if (!name || drag) return;
    ev.preventDefault();
    mark("keys");
    const group = name.replace(/-(left|right|up|down)$/, "");
    const cap = root.querySelector(`[data-group="${group}"]`);
    cap?.classList.add("pressed");
    setTimeout(() => cap?.classList.remove("pressed"), 140);
    run(name);
  });

  // ---- controles em volta -----------------------------------------------------

  root.addEventListener("click", (ev) => {
    const act = ev.target.closest("button[data-run]");
    if (act) return run(act.dataset.run);
    const app = ev.target.closest("button[data-open]");
    if (app) {
      stopIntro();
      open(app.dataset.open);
      mark("open");
    }
  });
  root.querySelectorAll("button[data-open]").forEach((b) => (b.innerHTML = ICONS[b.dataset.open]));
  root.querySelector("[data-act=tiling]").addEventListener("change", () => run("toggle"));

  const bind = (name, apply) => {
    const input = root.querySelector(`[data-act=${name}]`);
    const out = root.querySelector(`[data-out=${name}]`);
    const update = () => {
      if (out) out.textContent = input.value;
      apply(input);
    };
    input.addEventListener("input", () => (stopIntro(), update()));
    update();
  };
  bind("gap", (i) => (desk.setGap(Number(i.value)), render({ animate: false })));
  bind("duration", (i) => (anim.duration = Number(i.value)));
  bind("curve", (i) => (anim.curve = i.value));
  bind("border", (i) => stage.style.setProperty("--border", i.checked ? "3px" : "0px"));

  // ---- tamanho ----------------------------------------------------------------

  function fit() {
    const width = frame.clientWidth;
    const next = width < 640 ? SIZES.narrow : SIZES.wide;
    scale = width / next.width;
    Object.assign(stage.style, { width: `${next.width}px`, height: `${next.height}px`, transform: `scale(${scale})` });
    frame.style.height = `${next.height * scale}px`;
    if (next !== size) {
      size = next;
      desk.area = areaOf(size);
      for (const w of desk.windows.values()) if (w.floating) w.floating = desk.cascade(Number(w.id.slice(1)));
      render({ animate: false });
    }
  }
  new ResizeObserver(fit).observe(frame);

  const clock = root.querySelector(".clock");
  clock.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  root.classList.add("ready");
  fit();

  // Abertura: as janelas chegam uma a uma e se arrumam. Qualquer ação interrompe.
  desk.open("editor");
  render({ animate: false });
  if (reduced.matches) {
    desk.open("terminal");
    desk.open("files");
    render({ animate: false });
  } else {
    intro = ["terminal", "files"].map((app, i) => setTimeout(() => open(app), 700 * (i + 1)));
  }

  return {
    /** Chamado quando o idioma muda. */
    relabel() {
      say(statusKey);
      render({ animate: false });
    },
  };
}
