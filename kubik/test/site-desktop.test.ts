// @ts-expect-error: sem @types/node (só este teste usa o Node)
import { readFileSync } from "node:fs";
import { buildSync } from "esbuild";
import { describe, expect, it } from "vitest";
// @ts-expect-error: módulo JS puro do site (sem tipos)
import { Desktop, MAX_WINDOWS, TAB_HEIGHT } from "../../site/desktop.js";

const AREA = { x: 0, y: 0, width: 1200, height: 800 };
const make = (n: number) => {
  const d = new Desktop(AREA, 0);
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push(d.open("terminal"));
  return { d, ids };
};
const rect = (d: any, id: string) => d.view().windows.get(id).rect;
const center = (r: any) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

describe("site: o núcleo gerado", () => {
  it("site/core.js está em dia com kubik/src (npm run build:site)", () => {
    const script: string = JSON.parse(readFileSync("package.json", "utf8")).scripts["build:site"];
    const banner = /--banner:js='([^']+)'/.exec(script)![1];
    const out = buildSync({
      entryPoints: ["src/site/core.ts"], bundle: true, format: "esm", target: "es2020",
      banner: { js: banner }, write: false, outfile: "../site/core.js",
    }).outputFiles[0].text;
    expect(readFileSync("../site/core.js", "utf8")).toBe(out);
  });
});

describe("site: desktop interativo", () => {
  it("divide sempre a maior: cheia, metades, quadrantes", () => {
    const { d, ids } = make(1);
    expect(rect(d, ids[0])).toEqual(AREA);
    for (let i = 0; i < 3; i++) ids.push(d.open("files"));
    for (const id of ids) expect(rect(d, id)).toMatchObject({ width: 600, height: 400 });
  });

  it("limite de janelas", () => {
    const { d } = make(MAX_WINDOWS);
    expect(d.open("terminal")).toBeNull();
  });

  it("soltar no centro troca; na borda divide; parado empilha", () => {
    const { d, ids: [a, b, c] } = make(3);
    const ra = rect(d, a);
    const rb = rect(d, b);
    expect(d.dropTarget(a, center(rb))).toMatchObject({ zone: "swap", target: b, ghost: ra });
    expect(d.drop(a, center(rb))).toBe("swap");
    expect(rect(d, a)).toEqual(rb);

    const rc = rect(d, c);
    expect(d.drop(a, { x: rc.x + 5, y: rc.y + rc.height / 2 })).toBe("left");
    expect(rect(d, a).x).toBeLessThan(rect(d, c).x);

    expect(d.drop(a, center(rect(d, c)), c)).toBe("stack");
    const { tabs, windows } = d.view();
    expect(tabs).toHaveLength(1);
    expect(tabs[0].active).toBe(a);
    expect(windows.get(c).visible).toBe(false);
    expect(windows.get(a).rect.y).toBe(tabs[0].bar.y + TAB_HEIGHT);
  });

  it("solta sobre si mesma: volta ao lugar", () => {
    const { d, ids: [a] } = make(2);
    expect(d.drop(a, center(rect(d, a)))).toBeNull();
  });

  it("abas: alternar, tirar pelo ×, fechar mantém o foco na pilha", () => {
    const { d, ids: [a, b] } = make(2);
    d.drop(a, center(rect(d, b)), b);
    expect(d.cycleTab()).toBe(true);
    expect(d.focused).toBe(b);
    expect(d.unstack(b)).toBe(true);
    expect(d.view().tabs).toHaveLength(0);
    d.drop(a, center(rect(d, b)), b);
    d.close(a);
    expect(d.focused).toBe(b);
    expect(d.view().windows.get(b).visible).toBe(true);
  });

  it("teclado: foco, mover, redimensionar, girar", () => {
    const { d, ids: [a, b] } = make(2);
    expect(d.focused).toBe(b);
    d.focusDirection("left");
    expect(d.focused).toBe(a);
    d.moveDirection("right");
    expect(rect(d, a).x).toBe(600);
    d.resizeDirection("left");
    expect(rect(d, a).width).toBe(660);
    d.rotate();
    expect(rect(d, a).width).toBe(1200);
  });

  it("monocle: uma por vez, na tela inteira; ←/→ passam pelas janelas", () => {
    const { d, ids } = make(3);
    d.toggleMonocle();
    const shown = () => [...d.view().windows].filter(([, v]: any) => v.visible).map(([id]) => id);
    expect(shown()).toEqual([ids[2]]);
    expect(rect(d, ids[2])).toEqual(AREA);
    d.focusDirection("right");
    expect(shown()).toEqual([d.focused]);
    expect(d.focused).not.toBe(ids[2]);
  });

  it("flutuar e desligar o tiling", () => {
    const { d, ids: [a, b] } = make(2);
    d.toggleFloat();
    expect(d.view().windows.get(b).floating).toBe(true);
    expect(rect(d, a)).toEqual(AREA);
    d.toggleTiling();
    expect([...d.view().windows.values()].every((v: any) => v.floating)).toBe(true);
    d.toggleTiling();
    expect(d.view().windows.get(a).floating).toBe(false);
    // Quem o usuário deixou flutuando continua assim.
    expect(d.view().windows.get(b).floating).toBe(true);
  });
});
