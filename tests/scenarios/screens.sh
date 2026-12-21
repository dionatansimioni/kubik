# Troca de tela (issue #4), com duas telas virtuais.
source /work/testenv/lib.sh

open_window Alpha 400x300 "#8b2f2f"
open_window Beta 400x300 "#2f6b2f"
dbus-send --session --print-reply --dest=org.kde.KWin /Scripting \
    org.kde.kwin.Scripting.loadScript string:/work/testenv/probe/signals.js string:signals |
    awk '/int32/ {print $2}' > /tmp/probe-id
dbus-send --session --print-reply --dest=org.kde.KWin "/Scripting/Script$(cat /tmp/probe-id)" org.kde.kwin.Script.run >/dev/null

# Beta "briga" com o tile (se move sozinha várias vezes) até o Kubik desistir.
for i in 1 2 3 4 5; do
    kwin_eval "win('Beta').frameGeometry = {x: 100, y: 100, width: 500, height: 400}"
done
dump_windows rebel

# Em outra tela ela ganha outra chance.
mark move
kwin_eval "workspace.sendClientToScreen(win('Beta'), workspace.screens[1])"
sleep 1
dump_windows moved

# A segunda tela é desligada e ligada de novo.
command -v kscreen-doctor >&2 || echo "sem kscreen-doctor" >&2
kscreen-doctor -o >&2 || true
mark off
kscreen-doctor output.Virtual-1.disable >&2 || true
sleep 3
dump_windows off
mark on
kscreen-doctor output.Virtual-1.enable >&2 || true
sleep 3
dump_windows on
