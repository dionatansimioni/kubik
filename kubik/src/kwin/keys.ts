/**
 * Atalhos de teclado do kubik (estilo Pop!_Shell). O Kubik.qml registra um
 * KWin.ShortcutHandler por ação; o install.sh libera as teclas que o KDE usa
 * por padrão (quick tile, mandar para outra tela, trocar de janela por
 * direção) e as atribui a estas ações. A tabela do install.sh tem que bater
 * com esta (tests/test_build.py confere).
 *
 * O texto (o que aparece em Configurações › Atalhos) segue o idioma do
 * sistema. O `name` nunca é traduzido: é a chave.
 */
import type { Direction } from "../core/direction";

export type KeyAction =
  | { kind: "focus" | "move" | "resize"; dir: Direction }
  | { kind: "rotate" | "float" | "monocle" };

export interface KeyBinding {
  /** Nome da ação no kglobalaccel (não traduzir: é a chave da configuração). */
  name: string;
  text: string;
  sequence: string;
  action: KeyAction;
}

export const LANGS = ["en", "pt", "pl", "fr", "de", "es", "ja", "ko", "zh_CN", "zh_TW"] as const;
export type Lang = (typeof LANGS)[number];

/** Aceita o nome do locale do Qt e também as etiquetas BCP 47 de uiLanguages. */
export function langOf(locale: string | null | undefined): Lang {
  const [code, ...tags] = String(locale ?? "").toLowerCase().split(/[_.-]/);
  if (code === "zh") {
    if (tags.includes("hans")) return "zh_CN";
    return tags.some((t) => ["tw", "hk", "mo", "hant"].includes(t)) ? "zh_TW" : "zh_CN";
  }
  return LANGS.find((l) => l === code) ?? "en";
}

const ARROW: Record<Direction, string> = { left: "Left", right: "Right", up: "Up", down: "Down" };
const DIRS: Direction[] = ["left", "right", "up", "down"];

const TEXT: Record<Lang, Record<string, (d?: Direction) => string>> = {
  en: {
    focus: (d) => `Kubik: focus the window ${{ left: "to the left", right: "to the right", up: "above", down: "below" }[d!]}`,
    move: (d) => `Kubik: move the window ${{ left: "left", right: "right", up: "up", down: "down" }[d!]}`,
    resize: (d) => `Kubik: move the window's border ${{ left: "left", right: "right", up: "up", down: "down" }[d!]}`,
    rotate: () => "Kubik: rotate the split (side by side ↔ stacked)",
    float: () => "Kubik: float / tile the focused window",
    monocle: () => "Kubik: monocle (windows fill the screen)",
    toggle: () => "Kubik: toggle tiling",
    nextTab: () => "Kubik: next tab in the stack",
    prevTab: () => "Kubik: previous tab in the stack",
    logState: () => "Kubik: log the state (diagnostics)",
  },
  pt: {
    focus: (d) => `Kubik: focar a janela ${{ left: "à esquerda", right: "à direita", up: "acima", down: "abaixo" }[d!]}`,
    move: (d) => `Kubik: mover a janela para ${{ left: "a esquerda", right: "a direita", up: "cima", down: "baixo" }[d!]}`,
    resize: (d) => `Kubik: mover a divisa da janela para ${{ left: "a esquerda", right: "a direita", up: "cima", down: "baixo" }[d!]}`,
    rotate: () => "Kubik: girar a divisão (lado a lado ↔ um sobre o outro)",
    float: () => "Kubik: flutuar/voltar ao tiling (janela em foco)",
    monocle: () => "Kubik: monocle (janelas em tela inteira)",
    toggle: () => "Kubik: liga/desliga o tiling",
    nextTab: () => "Kubik: próxima aba da pilha",
    prevTab: () => "Kubik: aba anterior da pilha",
    logState: () => "Kubik: registra o estado no log (diagnóstico)",
  },
  pl: {
    focus: (d) => `Kubik: uaktywnij okno ${{ left: "po lewej", right: "po prawej", up: "powyżej", down: "poniżej" }[d!]}`,
    move: (d) => `Kubik: przesuń okno ${{ left: "w lewo", right: "w prawo", up: "w górę", down: "w dół" }[d!]}`,
    resize: (d) => `Kubik: przesuń obramowanie okna ${{ left: "w lewo", right: "w prawo", up: "w górę", down: "w dół" }[d!]}`,
    rotate: () => "Kubik: obróć podział (obok siebie ↔ jedno nad drugim)",
    float: () => "Kubik: przełącz pomiędzy pływaniem i kafelkowaniem aktywnego okna",
    monocle: () => "Kubik: monokl (okna wypełniają ekran)",
    toggle: () => "Kubik: przełącz kafelkowanie",
    nextTab: () => "Kubik: następna karta w stosie",
    prevTab: () => "Kubik: poprzednia karta w stosie",
    logState: () => "Kubik: zapisz stan w dzienniku (diagnostyka)",
  },
  fr: {
    focus: (d) => `Kubik: donner le focus à la fenêtre ${{ left: "à gauche", right: "à droite", up: "au-dessus", down: "au-dessous" }[d!]}`,
    move: (d) => `Kubik: déplacer la fenêtre ${{ left: "vers la gauche", right: "vers la droite", up: "vers le haut", down: "vers le bas" }[d!]}`,
    resize: (d) => `Kubik: déplacer la bordure de la fenêtre ${{ left: "vers la gauche", right: "vers la droite", up: "vers le haut", down: "vers le bas" }[d!]}`,
    rotate: () => "Kubik: faire pivoter la séparation (côte à côte ↔ superposition)",
    float: () => "Kubik: basculer la fenêtre active entre mode flottant et mosaïque",
    monocle: () => "Kubik: monocle (les fenêtres remplissent l’écran)",
    toggle: () => "Kubik: activer ou désactiver la mosaïque",
    nextTab: () => "Kubik: onglet suivant de la pile",
    prevTab: () => "Kubik: onglet précédent de la pile",
    logState: () => "Kubik: journaliser l’état (diagnostic)",
  },
  de: {
    focus: (d) => `Kubik: Fenster ${{ left: "links", right: "rechts", up: "oben", down: "unten" }[d!]} aktivieren`,
    move: (d) => `Kubik: Fenster nach ${{ left: "links", right: "rechts", up: "oben", down: "unten" }[d!]} verschieben`,
    resize: (d) => `Kubik: Fensterrahmen nach ${{ left: "links", right: "rechts", up: "oben", down: "unten" }[d!]} verschieben`,
    rotate: () => "Kubik: Teilung drehen (nebeneinander ↔ übereinander)",
    float: () => "Kubik: aktives Fenster frei bewegen oder anordnen",
    monocle: () => "Kubik: Monokel (Fenster füllen den Bildschirm aus)",
    toggle: () => "Kubik: automatische Fensteranordnung umschalten",
    nextTab: () => "Kubik: nächstes Unterfenster im Stapel",
    prevTab: () => "Kubik: vorheriges Unterfenster im Stapel",
    logState: () => "Kubik: Zustand protokollieren (Diagnose)",
  },
  es: {
    focus: (d) => `Kubik: dar el foco a la ventana ${{ left: "de la izquierda", right: "de la derecha", up: "de arriba", down: "de abajo" }[d!]}`,
    move: (d) => `Kubik: mover la ventana ${{ left: "a la izquierda", right: "a la derecha", up: "hacia arriba", down: "hacia abajo" }[d!]}`,
    resize: (d) => `Kubik: mover el contorno de la ventana ${{ left: "a la izquierda", right: "a la derecha", up: "hacia arriba", down: "hacia abajo" }[d!]}`,
    rotate: () => "Kubik: girar la división (en paralelo ↔ apiladas)",
    float: () => "Kubik: alternar entre ventana flotante y mosaico para la ventana activa",
    monocle: () => "Kubik: monóculo (las ventanas llenan la pantalla)",
    toggle: () => "Kubik: conmutar el mosaico",
    nextTab: () => "Kubik: siguiente pestaña de la pila",
    prevTab: () => "Kubik: pestaña anterior de la pila",
    logState: () => "Kubik: registrar el estado (diagnóstico)",
  },
  ja: {
    focus: (d) => `Kubik: ${{ left: "左", right: "右", up: "上", down: "下" }[d!]}のウィンドウにフォーカス`,
    move: (d) => `Kubik: ウィンドウを${{ left: "左", right: "右", up: "上", down: "下" }[d!]}に移動`,
    resize: (d) => `Kubik: ウィンドウの枠線を${{ left: "左", right: "右", up: "上", down: "下" }[d!]}に移動`,
    rotate: () => "Kubik: 分割方向を変更 (横並び ↔ 縦並び)",
    float: () => "Kubik: フォーカスのあるウィンドウをフローティングとタイル表示の間で切り替え",
    monocle: () => "Kubik: モノクル (ウィンドウを画面いっぱいに表示)",
    toggle: () => "Kubik: タイル化を切り替え",
    nextTab: () => "Kubik: スタック内の次のタブ",
    prevTab: () => "Kubik: スタック内の前のタブ",
    logState: () => "Kubik: 状態をログに記録 (診断)",
  },
  ko: {
    focus: (d) => `Kubik: ${{ left: "왼쪽", right: "오른쪽", up: "위쪽", down: "아래쪽" }[d!]} 창으로 포커스 이동`,
    move: (d) => `Kubik: 창을 ${{ left: "왼쪽으로", right: "오른쪽으로", up: "위로", down: "아래로" }[d!]} 이동`,
    resize: (d) => `Kubik: 창 테두리를 ${{ left: "왼쪽으로", right: "오른쪽으로", up: "위로", down: "아래로" }[d!]} 이동`,
    rotate: () => "Kubik: 분할 방향 전환(가로 ↔ 세로)",
    float: () => "Kubik: 포커스가 있는 창의 떠다님과 타일링 전환",
    monocle: () => "Kubik: 모노클(창으로 화면 채우기)",
    toggle: () => "Kubik: 타일링 전환",
    nextTab: () => "Kubik: 스택의 다음 탭",
    prevTab: () => "Kubik: 스택의 이전 탭",
    logState: () => "Kubik: 상태 기록(진단)",
  },
  zh_CN: {
    focus: (d) => `Kubik: 将焦点切换到${{ left: "左侧", right: "右侧", up: "上方", down: "下方" }[d!]}的窗口`,
    move: (d) => `Kubik: 向${{ left: "左", right: "右", up: "上", down: "下" }[d!]}移动窗口`,
    resize: (d) => `Kubik: 向${{ left: "左", right: "右", up: "上", down: "下" }[d!]}移动窗口边框`,
    rotate: () => "Kubik: 旋转分割方向（并排 ↔ 堆叠）",
    float: () => "Kubik: 切换焦点窗口的悬浮和平铺模式",
    monocle: () => "Kubik: 单窗模式（窗口占满屏幕）",
    toggle: () => "Kubik: 切换平铺",
    nextTab: () => "Kubik: 堆叠中的下一个标签页",
    prevTab: () => "Kubik: 堆叠中的上一个标签页",
    logState: () => "Kubik: 记录状态（诊断）",
  },
  zh_TW: {
    focus: (d) => `Kubik: 將焦點切換到${{ left: "左方", right: "右方", up: "上方", down: "下方" }[d!]}的視窗`,
    move: (d) => `Kubik: 向${{ left: "左", right: "右", up: "上", down: "下" }[d!]}移動視窗`,
    resize: (d) => `Kubik: 向${{ left: "左", right: "右", up: "上", down: "下" }[d!]}移動視窗邊框`,
    rotate: () => "Kubik: 旋轉分割方向（並排 ↔ 堆疊）",
    float: () => "Kubik: 切換焦點視窗的浮動與鋪排模式",
    monocle: () => "Kubik: 單窗模式（視窗填滿螢幕）",
    toggle: () => "Kubik: 切換鋪排",
    nextTab: () => "Kubik: 堆疊中的下一個分頁",
    prevTab: () => "Kubik: 堆疊中的上一個分頁",
    logState: () => "Kubik: 記錄狀態（診斷）",
  },
};

/** Texto de um atalho fixo do Kubik.qml (toggle, abas, log) no idioma dado. */
export function shortcutText(lang: Lang, key: "toggle" | "nextTab" | "prevTab" | "logState"): string {
  return TEXT[lang][key]();
}

export function keyBindings(lang: Lang = "en"): KeyBinding[] {
  const t = TEXT[lang];
  return [
    ...DIRS.map((dir) => ({
      name: `Kubik: Focus ${ARROW[dir]}`,
      text: t.focus(dir),
      sequence: `Meta+${ARROW[dir]}`,
      action: { kind: "focus" as const, dir },
    })),
    ...DIRS.map((dir) => ({
      name: `Kubik: Move ${ARROW[dir]}`,
      text: t.move(dir),
      sequence: `Meta+Shift+${ARROW[dir]}`,
      action: { kind: "move" as const, dir },
    })),
    ...DIRS.map((dir) => ({
      name: `Kubik: Resize ${ARROW[dir]}`,
      text: t.resize(dir),
      sequence: `Meta+Alt+${ARROW[dir]}`,
      action: { kind: "resize" as const, dir },
    })),
    { name: "Kubik: Rotate split", text: t.rotate(), sequence: "Meta+O", action: { kind: "rotate" } },
    { name: "Kubik: Toggle floating", text: t.float(), sequence: "Meta+F", action: { kind: "float" } },
    { name: "Kubik: Toggle monocle", text: t.monocle(), sequence: "Meta+M", action: { kind: "monocle" } },
  ];
}

/** Os atalhos fixos do Kubik.qml (fora da tabela acima), com a tecla padrão. */
export const FIXED_SHORTCUTS = [
  { name: "Kubik: Toggle tiling", key: "toggle", sequence: "Meta+Y" },
  { name: "Kubik: Next tab", key: "nextTab", sequence: "Meta+Ctrl+Tab" },
  { name: "Kubik: Previous tab", key: "prevTab", sequence: "Meta+Ctrl+Shift+Tab" },
] as const;

/** Todos os atalhos que o usuário pode mudar (o "Log state", de diagnóstico, fica de fora). */
export function allShortcuts(lang: Lang = "en"): Array<{ name: string; text: string; sequence: string }> {
  const fixed = FIXED_SHORTCUTS.map((f) => ({ name: f.name, text: shortcutText(lang, f.key), sequence: f.sequence }));
  return [fixed[0], ...keyBindings(lang).map(({ name, text, sequence }) => ({ name, text, sequence })), fixed[1], fixed[2]];
}
