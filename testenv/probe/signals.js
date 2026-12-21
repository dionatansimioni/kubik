// Registra a ordem dos sinais de troca de tela (fica carregado até o fim).
workspace.screensChanged.connect(() => console.warn("SIGNAL screensChanged " + workspace.screens.length));
workspace.stackingOrder.filter((w) => w.normalWindow).forEach((w) =>
    w.outputChanged.connect(() => console.warn("SIGNAL outputChanged " + w.caption + " " + w.output.name)));
