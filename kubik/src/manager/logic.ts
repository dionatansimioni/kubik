/**
 * Lógica pura do gerenciador do Kubik (kubik/manager: um app Qt próprio, com
 * o Qt dentro do AppImage): a janela do AppImage e da entrada "Kubik" do menu.
 * Decide o que mostrar e que ações oferecer a partir do estado no sistema (os
 * mesmos comandos da bandeja: src/tray/logic.ts) e monta os comandos de shell.
 *
 * Os textos ficam aqui (o app não usa o i18n do KDE).
 */
import { LANGS, langOf, type Lang } from "../kwin/keys";
import {
  INSTALLED_SYS,
  logoutCommand as trayLogoutCommand,
  restartPanelCommand as trayRestartPanelCommand,
  type Release,
  type Status,
  type SysPath,
  compareVersions,
  DATA_DIR,
  installedVersion,
  isVersion,
  newerRelease,
  parseStatus,
  releasesCommand,
  statusCommand,
  updateCommand,
} from "../tray/logic";

export { compareVersions, newerRelease, parseStatus, releasesCommand, statusCommand };

/** O sys.sh do pacote que vem no AppImage ou, sem ele, o da bandeja instalada. */
export function sysPath(bundleDir: string): SysPath {
  return bundleDir ? `${bundleDir}/sys.sh` : INSTALLED_SYS;
}

export type Action = "install" | "update" | "repair" | "remove" | "settings";

export interface Plan {
  installed: string | null;
  /** A melhor versão para instalar/atualizar e de onde ela vem. */
  available: string | null;
  source: "bundle" | "github" | null;
  /** Ações, na ordem dos botões (a principal por último, à direita). */
  actions: Action[];
  /** Avisos de estado. */
  /** dbus/fetch: programa faltando no sistema (sys.sh); o comando que instala fica em hints. */
  /** restart: a bandeja mudou com este plasmashell rodando (reiniciar o painel ou a sessão). */
  warnings: Array<"effect" | "script" | "dbus" | "fetch" | "restart">;
  hints: { dbus: string | null; fetch: string | null };
  /** Componentes que faltam numa instalação incompleta. */
  missing: Array<"script" | "effect" | "tray">;
}

/**
 * bundled: a versão que vem no AppImage (o pacote junto) ou null.
 * release: o release mais novo do GitHub (ou null: sem rede, nada novo).
 */
export function plan(status: Status | null, bundled: string | null, release: Release | null): Plan {
  const installed = installedVersion(status);
  const bundle = bundled && isVersion(bundled) ? bundled : null;
  let available: string | null = bundle;
  let source: Plan["source"] = bundle ? "bundle" : null;
  if (release && (!available || compareVersions(release.version, available) > 0)) {
    available = release.version;
    source = "github";
  }
  const missing: Plan["missing"] = [];
  const warnings: Plan["warnings"] = [];
  const actions: Action[] = [];
  const tools = status?.missing ?? { dbus: null, fetch: null };
  // Sem cliente de D-Bus, o estado "carregado" não vale: avisa o que instalar.
  if (tools.dbus) warnings.push("dbus");
  if (tools.fetch) warnings.push("fetch");
  if (!installed) {
    if (available) actions.push("install");
  } else {
    for (const k of ["script", "effect", "tray"] as const) if (status && !status[k]) missing.push(k);
    if (!tools.dbus && status?.script && !status.scriptLoaded) warnings.push("script");
    if (!tools.dbus && status?.effect && !status.effectLoaded) warnings.push("effect");
    if (status?.plasmaRestart) warnings.push("restart");
    if (status?.tray) actions.push("settings");
    actions.push("remove");
    if (available && compareVersions(available, installed) > 0) actions.push("update");
    else if (missing.length && available) actions.push("repair");
  }
  return { installed, available, source, actions, warnings, missing, hints: { dbus: tools.dbus, fetch: tools.fetch } };
}

/** Aspas simples de shell. */
function q(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

/** Instalar/atualizar/reparar: do pacote que vem no AppImage ou do release do GitHub. */
export function installCommand(source: Plan["source"], bundleDir: string, release: Release | null): string {
  if (source === "github" && release) return updateCommand(release, sysPath(bundleDir));
  if (source === "bundle" && bundleDir) return `bash ${q(`${bundleDir}/install.sh`)}`;
  throw new Error("nada para instalar");
}

/** Remover: a cópia guardada pelo install.sh ou, sem ela, a do pacote junto. */
export function removeCommand(bundleDir: string): string {
  const stored = `"${DATA_DIR}/uninstall.sh"`;
  const fallback = bundleDir ? `bash ${q(`${bundleDir}/uninstall.sh`)}` : "false";
  return `if [ -f ${stored} ]; then bash ${stored}; else ${fallback}; fi`;
}

/** Reiniciar o painel (plasmashell), pelo sys.sh do pacote junto ou o da bandeja. */
export function restartPanelCommand(bundleDir: string): string {
  return trayRestartPanelCommand(sysPath(bundleDir));
}

/** Abrir a tela de encerrar a sessão do KDE. */
export function logoutCommand(bundleDir: string): string {
  return trayLogoutCommand(sysPath(bundleDir));
}

/** Configurações: a bandeja numa janela (plasmawindowed), ao lado do gerenciador. */
export function settingsCommand(): string {
  return "setsid plasmawindowed io.github.dionatansimioni.kubik >/dev/null 2>&1 < /dev/null &";
}

// ---- textos ------------------------------------------------------------------

const TEXTS = {
  title: [
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
    "Kubik",
  ],
  tagline: [
    "Auto-tiling for KDE Plasma",
    "Auto-tiling para o KDE Plasma",
    "Automatyczne kafelkowanie w KDE Plasma",
    "Mosaïque automatique pour KDE Plasma",
    "Automatisches Kacheln für KDE Plasma",
    "Mosaico automático para KDE Plasma",
    "KDE Plasma の自動タイル化",
    "KDE Plasma 자동 타일링",
    "KDE Plasma 自动平铺",
    "KDE Plasma 自動鋪排",
  ],
  checking: [
    "Checking…",
    "Verificando…",
    "Sprawdzanie…",
    "Vérification…",
    "Wird überprüft…",
    "Comprobando…",
    "確認中…",
    "확인 중…",
    "正在检查…",
    "正在檢查…",
  ],
  installed: [
    "Installed",
    "Instalado",
    "Zainstalowano",
    "Installé",
    "Installiert",
    "Instalado",
    "インストール済み",
    "설치됨",
    "已安装",
    "已安裝",
  ],
  notInstalled: [
    "Not installed",
    "Não instalado",
    "Nie zainstalowano",
    "Non installé",
    "Nicht installiert",
    "Sin instalar",
    "未インストール",
    "설치되지 않음",
    "未安装",
    "未安裝",
  ],
  available: [
    "Available",
    "Disponível",
    "Dostępne",
    "Disponible",
    "Verfügbar",
    "Disponible",
    "利用可能",
    "사용 가능",
    "可用版本",
    "可用版本",
  ],
  upToDate: [
    "Up to date",
    "Em dia",
    "Aktualne",
    "À jour",
    "Aktuell",
    "Al día",
    "最新です",
    "최신 버전",
    "已是最新版本",
    "已是最新版本",
  ],
  fromGithub: [
    "%1 on GitHub",
    "%1 no GitHub",
    "%1 na GitHubie",
    "%1 sur GitHub",
    "%1 auf GitHub",
    "%1 en GitHub",
    "GitHub の %1",
    "GitHub의 %1",
    "GitHub 上的 %1",
    "GitHub 上的 %1",
  ],
  missing: [
    "Incomplete: %1 missing.",
    "Incompleto: falta %1.",
    "Instalacja niepełna. Brakuje elementów: %1.",
    "Installation incomplète. Éléments manquants : %1.",
    "Unvollständig. Es fehlt: %1.",
    "Instalación incompleta. Falta lo siguiente: %1.",
    "インストールが不完全です。不足している項目: %1。",
    "설치가 불완전합니다. 누락된 항목: %1.",
    "安装不完整，缺少%1。",
    "安裝不完整，缺少%1。",
  ],
  part_script: [
    "the tiling script",
    "o script de tiling",
    "skrypt kafelkowania",
    "le script de mise en mosaïque",
    "das Skript zur Fensteranordnung",
    "el script de mosaico",
    "タイル化スクリプト",
    "타일링 스크립트",
    "平铺脚本",
    "鋪排指令稿",
  ],
  part_effect: [
    "the animations",
    "as animações",
    "animacje",
    "les animations",
    "die Animationen",
    "las animaciones",
    "アニメーション",
    "애니메이션",
    "动画",
    "動畫",
  ],
  part_tray: [
    "the tray icon",
    "o ícone da bandeja",
    "ikona w tacce systemowej",
    "l’icône de la boîte à miniatures",
    "das Symbol im Systemabschnitt der Kontrollleiste",
    "el icono de la bandeja del sistema",
    "システムトレイのアイコン",
    "시스템 트레이 아이콘",
    "系统托盘图标",
    "系統匣圖示",
  ],
  warn_effect: [
    "Animations start after you log out and back in.",
    "As animações começam depois que você sair e entrar na sessão.",
    "Animacje zaczną działać po wylogowaniu i ponownym zalogowaniu.",
    "Les animations démarreront à votre prochaine connexion.",
    "Die Animationen starten nach der nächsten Ab- und Anmeldung.",
    "Las animaciones se iniciarán cuando cierre la sesión y vuelva a iniciarla.",
    "ログアウトして再度ログインするとアニメーションが始まります。",
    "로그아웃한 후 다시 로그인하면 애니메이션이 시작됩니다.",
    "注销并重新登录后，动画将开始生效。",
    "登出再重新登入後，動畫就會生效。",
  ],
  warn_restart: [
    "To finish updating Kubik, restart the panel (it disappears for 2 or 3 seconds) or log out and back in.",
    "Para concluir a atualização do Kubik, reinicie o painel (ele some da tela por 2 ou 3 segundos) ou saia e entre na sessão.",
    "Aby dokończyć aktualizację Kubika, uruchom panel ponownie (zniknie na 2 lub 3 sekundy) lub wyloguj się i zaloguj ponownie.",
    "Pour terminer la mise à jour de Kubik, redémarrez le tableau de bord (il disparaîtra pendant 2 ou 3 secondes) ou déconnectez-vous puis reconnectez-vous.",
    "Starten Sie zum Abschließen der Aktualisierung von Kubik die Kontrollleiste neu (sie verschwindet für 2 oder 3 Sekunden) oder melden Sie sich ab und wieder an.",
    "Para terminar de actualizar Kubik, reinicie el panel (desaparecerá durante 2 o 3 segundos) o cierre la sesión y vuelva a iniciarla.",
    "Kubik の更新を完了するには、パネルを再起動するか (2 ～ 3 秒間消えます)、ログアウトして再度ログインしてください。",
    "Kubik 업데이트를 완료하려면 패널을 다시 시작하거나(2~3초 동안 사라짐) 로그아웃한 후 다시 로그인하십시오.",
    "要完成 Kubik 更新，请重启面板（面板会消失 2 到 3 秒）或注销后重新登录。",
    "若要完成 Kubik 更新，請重新啟動面板（面板會消失 2 到 3 秒），或登出再重新登入。",
  ],
  restartPanel: [
    "Restart panel",
    "Reiniciar o painel",
    "Uruchom panel ponownie",
    "Redémarrer le tableau de bord",
    "Kontrollleiste neu starten",
    "Reiniciar el panel",
    "パネルを再起動",
    "패널 다시 시작",
    "重启面板",
    "重新啟動面板",
  ],
  logout: [
    "Log out",
    "Encerrar a sessão",
    "Wyloguj",
    "Se déconnecter",
    "Abmelden",
    "Cerrar sesión",
    "ログアウト",
    "로그아웃",
    "注销",
    "登出",
  ],
  warn_script: [
    "The tiling script is not running. Turn it on in System Settings › Window Management › KWin Scripts.",
    "O script de tiling não está rodando. Ative em Configurações do Sistema › Gerenciamento de janelas › Scripts do KWin.",
    "Skrypt kafelkowania nie działa. Włącz go w Ustawieniach systemowych › Zarządzanie oknami › Skrypty KWin.",
    "Le script de mise en mosaïque est inactif. Activez-le dans Configuration du système › Gestion des fenêtres › Scripts de KWin.",
    "Das Skript zur Fensteranordnung läuft nicht. Aktivieren Sie es unter Systemeinstellungen › Fensterverwaltung › KWin-Skripte.",
    "El script de mosaico no está activo. Actívelo en Preferencias del sistema › Gestión de ventanas › Scripts de KWin.",
    "タイル化スクリプトが実行されていません。システム設定 › ウィンドウの管理 › KWin スクリプトで有効にしてください。",
    "타일링 스크립트가 실행되고 있지 않습니다. 시스템 설정 › 창 관리 › KWin 스크립트에서 활성화하십시오.",
    "平铺脚本未运行。请在系统设置 › 窗口管理 › KWin 脚本中启用。",
    "鋪排指令稿尚未執行。請在系統設定 › 視窗管理 › KWin 指令稿中啟用。",
  ],
  warn_dbus: [
    "Kubik can't talk to KWin: a D-Bus tool is missing. Install it with: %1",
    "O Kubik não consegue falar com o KWin: falta um programa de D-Bus. Instale com: %1",
    "Kubik nie może połączyć się z KWin. Brakuje narzędzia D-Bus. Zainstaluj je poleceniem: %1",
    "Kubik ne peut pas communiquer avec KWin. Il manque un outil D-Bus. Installez-le avec : %1",
    "Kubik kann KWin nicht erreichen. Ein D-Bus-Werkzeug fehlt. Installieren Sie es mit: %1",
    "Kubik no puede comunicarse con KWin. Falta una herramienta de D-Bus. Instálela con: %1",
    "D-Bus ツールがないため Kubik は KWin と通信できません。次のコマンドでインストールしてください: %1",
    "D-Bus 도구가 없어서 Kubik에서 KWin과 통신할 수 없습니다. 다음 명령으로 설치하십시오: %1",
    "缺少 D-Bus 工具，Kubik 无法与 KWin 通信。请运行以下命令安装：%1",
    "缺少 D-Bus 工具，Kubik 無法與 KWin 通訊。請執行以下指令安裝：%1",
  ],
  warn_fetch: [
    "Can't check GitHub for new versions: a download tool is missing. Install it with: %1",
    "Não dá para procurar versões novas no GitHub: falta um programa de download. Instale com: %1",
    "Nie można sprawdzić nowych wersji na GitHubie. Brakuje narzędzia do pobierania. Zainstaluj je poleceniem: %1",
    "Impossible de rechercher les nouvelles versions sur GitHub. Il manque un outil de téléchargement. Installez-le avec : %1",
    "Die Suche nach neuen Versionen auf GitHub erfordert ein Download-Werkzeug. Installieren Sie es mit: %1",
    "No se pueden buscar nuevas versiones en GitHub. Falta una herramienta de descarga. Instálela con: %1",
    "ダウンロードツールがないため GitHub で新しいバージョンを確認できません。次のコマンドでインストールしてください: %1",
    "다운로드 도구가 없어서 GitHub에서 새 버전을 확인할 수 없습니다. 다음 명령으로 설치하십시오: %1",
    "缺少下载工具，无法在 GitHub 上检查新版本。请运行以下命令安装：%1",
    "缺少下載工具，無法在 GitHub 上檢查新版本。請執行以下指令安裝：%1",
  ],
  act_install: [
    "Install %1",
    "Instalar %1",
    "Zainstaluj %1",
    "Installer %1",
    "%1 installieren",
    "Instalar %1",
    "%1 をインストール",
    "%1 설치",
    "安装 %1",
    "安裝 %1",
  ],
  act_update: [
    "Update to %1",
    "Atualizar para %1",
    "Uaktualnij do %1",
    "Mettre à jour vers %1",
    "Auf %1 aktualisieren",
    "Actualizar a %1",
    "%1 に更新",
    "%1(으)로 업데이트",
    "更新到 %1",
    "更新至 %1",
  ],
  act_repair: [
    "Repair",
    "Reparar",
    "Napraw",
    "Réparer",
    "Reparieren",
    "Reparar",
    "修復",
    "복구",
    "修复",
    "修復",
  ],
  act_remove: [
    "Remove…",
    "Remover…",
    "Usuń…",
    "Supprimer…",
    "Entfernen…",
    "Eliminar…",
    "削除…",
    "삭제…",
    "移除…",
    "移除…",
  ],
  act_settings: [
    "Settings",
    "Configurações",
    "Ustawienia",
    "Configuration",
    "Einstellungen",
    "Preferencias",
    "設定",
    "설정",
    "设置",
    "設定",
  ],
  confirmRemove: [
    "Remove Kubik, its tray icon and its shortcuts?",
    "Remover o Kubik, o ícone da bandeja e os atalhos?",
    "Usunąć Kubika, jego ikonę w tacce systemowej i skróty?",
    "Supprimer Kubik, son icône de la boîte à miniatures et ses raccourcis ?",
    "Kubik, das Kontrollleistensymbol und die Kurzbefehle entfernen?",
    "¿Eliminar Kubik, su icono de la bandeja del sistema y sus atajos de teclado?",
    "Kubik とそのトレイアイコン、ショートカットを削除しますか？",
    "Kubik과 트레이 아이콘, 단축키를 삭제하시겠습니까?",
    "要移除 Kubik 及其托盘图标和快捷键吗？",
    "要移除 Kubik 及其系統匣圖示和捷徑嗎？",
  ],
  remove: [
    "Remove",
    "Remover",
    "Usuń",
    "Supprimer",
    "Entfernen",
    "Eliminar",
    "削除",
    "삭제",
    "移除",
    "移除",
  ],
  cancel: [
    "Cancel",
    "Cancelar",
    "Anuluj",
    "Annuler",
    "Abbrechen",
    "Cancelar",
    "キャンセル",
    "취소",
    "取消",
    "取消",
  ],
  busy_install: [
    "Installing…",
    "Instalando…",
    "Instalowanie…",
    "Installation…",
    "Wird installiert…",
    "Instalando…",
    "インストール中…",
    "설치 중…",
    "正在安装…",
    "正在安裝…",
  ],
  busy_update: [
    "Updating…",
    "Atualizando…",
    "Uaktualnianie…",
    "Mise à jour…",
    "Wird aktualisiert…",
    "Actualizando…",
    "更新中…",
    "업데이트 중…",
    "正在更新…",
    "正在更新…",
  ],
  busy_repair: [
    "Repairing…",
    "Reparando…",
    "Naprawianie…",
    "Réparation…",
    "Wird repariert…",
    "Reparando…",
    "修復中…",
    "복구 중…",
    "正在修复…",
    "正在修復…",
  ],
  busy_remove: [
    "Removing…",
    "Removendo…",
    "Usuwanie…",
    "Suppression…",
    "Wird entfernt…",
    "Eliminando…",
    "削除中…",
    "삭제 중…",
    "正在移除…",
    "正在移除…",
  ],
  done_install: [
    "Kubik %1 is installed.",
    "O Kubik %1 foi instalado.",
    "Zainstalowano Kubika %1.",
    "Kubik %1 est installé.",
    "Kubik %1 ist installiert.",
    "Se ha instalado Kubik %1.",
    "Kubik %1 をインストールしました。",
    "Kubik %1을(를) 설치했습니다.",
    "已安装 Kubik %1。",
    "已安裝 Kubik %1。",
  ],
  done_update: [
    "Updated to %1.",
    "Atualizado para %1.",
    "Uaktualniono do %1.",
    "Mise à jour vers %1 terminée.",
    "Auf %1 aktualisiert.",
    "Se ha actualizado a %1.",
    "%1 に更新しました。",
    "%1(으)로 업데이트했습니다.",
    "已更新到 %1。",
    "已更新至 %1。",
  ],
  done_repair: [
    "Repaired.",
    "Reparado.",
    "Naprawiono.",
    "Réparation terminée.",
    "Repariert.",
    "Reparación completada.",
    "修復しました。",
    "복구했습니다.",
    "已修复。",
    "已修復。",
  ],
  done_remove: [
    "Kubik was removed.",
    "O Kubik foi removido.",
    "Usunięto Kubika.",
    "Kubik a été supprimé.",
    "Kubik wurde entfernt.",
    "Se ha eliminado Kubik.",
    "Kubik を削除しました。",
    "Kubik을 삭제했습니다.",
    "已移除 Kubik。",
    "已移除 Kubik。",
  ],
  failed: [
    "Something went wrong (code %1). Check your internet connection and try again.",
    "Algo deu errado (código %1). Confira a conexão com a internet e tente de novo.",
    "Wystąpił błąd (kod %1). Sprawdź połączenie z internetem i spróbuj ponownie.",
    "Une erreur est survenue (code %1). Vérifiez votre connexion Internet et réessayez.",
    "Ein Fehler ist aufgetreten (Code %1). Prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.",
    "Se ha producido un error (código %1). Revise su conexión a Internet y vuelva a intentarlo.",
    "エラーが発生しました (コード %1)。インターネット接続を確認してやり直してください。",
    "오류가 발생했습니다(코드 %1). 인터넷 연결을 확인하고 다시 시도하십시오.",
    "发生错误（代码 %1）。请检查网络连接后重试。",
    "發生錯誤（代碼 %1）。請檢查網路連線後再試一次。",
  ],
  nothing: [
    "Kubik is not installed. Download the installer from GitHub.",
    "O Kubik não está instalado. Baixe o instalador no GitHub.",
    "Kubik nie jest zainstalowany. Pobierz instalator z GitHuba.",
    "Kubik n’est pas installé. Téléchargez le programme d’installation depuis GitHub.",
    "Kubik ist nicht installiert. Laden Sie das Installationsprogramm von GitHub herunter.",
    "Kubik no está instalado. Descargue el instalador de GitHub.",
    "Kubik がインストールされていません。GitHub からインストーラをダウンロードしてください。",
    "Kubik이 설치되어 있지 않습니다. GitHub에서 설치 프로그램을 다운로드하십시오.",
    "未安装 Kubik。请从 GitHub 下载安装程序。",
    "未安裝 Kubik。請從 GitHub 下載安裝程式。",
  ],
  keys: [
    "Meta+arrows move the focus between windows. KDE's quick tile on those keys is off until you remove Kubik.",
    "Meta+setas passam o foco entre as janelas. O quick tile do KDE nessas teclas fica desligado até remover o Kubik.",
    "Meta+strzałki uaktywniają sąsiednie okna. Szybkie kafelkowanie KDE tymi klawiszami jest wyłączone do czasu usunięcia Kubika.",
    "Méta+flèches déplace le focus entre les fenêtres. La mise en mosaïque rapide de KDE avec ces touches est désactivée jusqu’à la suppression de Kubik.",
    "Meta+Pfeiltasten wechseln das aktive Fenster. Bis zum Entfernen von Kubik ist die schnelle Fensteranordnung von KDE mit diesen Tasten deaktiviert.",
    "Meta+flechas cambia el foco entre ventanas. El mosaico rápido de KDE con esas teclas se desactiva hasta que elimine Kubik.",
    "Meta+矢印キーでウィンドウ間のフォーカスを移動します。Kubik を削除するまで、これらのキーによる KDE のクイックタイル化は無効です。",
    "Meta+화살표 키로 창 사이에서 포커스를 이동합니다. Kubik을 삭제할 때까지 이 키를 사용하는 KDE 빠른 타일링이 비활성화됩니다.",
    "Meta+方向键可在窗口间切换焦点。移除 Kubik 前，这些按键的 KDE 快速平铺功能将保持禁用。",
    "Meta+方向鍵可在視窗間切換焦點。移除 Kubik 前，這些按鍵的 KDE 快速鋪排功能會維持停用。",
  ],
} as const;

export type TextKey = keyof typeof TEXTS;

export { langOf };

export function tr(lang: Lang, key: TextKey, ...args: Array<string | number>): string {
  let s: string = TEXTS[key][LANGS.indexOf(lang)];
  args.forEach((a, i) => (s = s.split(`%${i + 1}`).join(String(a))));
  return s;
}

/** Texto do botão de uma ação. */
export function actionText(lang: Lang, a: Action, p: Plan): string {
  if (a === "install") return tr(lang, "act_install", p.available ?? "");
  if (a === "update") return tr(lang, "act_update", p.available ?? "");
  return tr(lang, `act_${a}` as TextKey);
}

/** "o script de tiling e as animações". */
export function missingText(lang: Lang, missing: Plan["missing"]): string {
  const parts = missing.map((m) => tr(lang, `part_${m}` as TextKey));
  if (parts.length <= 1) return parts.join("");
  const and = [" and ", " e ", " i ", " et ", " und ", " y ", "と", " 및 ", "和", "和"][LANGS.indexOf(lang)];
  return parts.slice(0, -1).join(["zh_CN", "zh_TW", "ja"].includes(lang) ? "、" : ", ") + and + parts[parts.length - 1];
}
