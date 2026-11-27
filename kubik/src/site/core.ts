/**
 * A parte pura do Kubik que o desktop interativo do site usa (site/desktop.js).
 * O esbuild gera site/core.js a partir daqui (npm run build:site), para a
 * demonstração dividir, trocar e empilhar exatamente como o programa.
 */
export { Tree } from "../core/tree";
export { dropZone } from "../core/zones";
export { neighbor, OPPOSITE } from "../core/direction";
export { inset } from "../core/rect";
