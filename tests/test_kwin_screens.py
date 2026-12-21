"""Integração: trocar de tela, com duas telas virtuais (KWin 6 real, issue #4).

Uma janela que o Kubik tinha deixado flutuante volta ao tile ao ir para outra
tela, e desligar e religar uma tela deixa tudo nos tiles.
"""
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from test_kwin_overlay import ROOT, kwin_env_available
from test_kwin_tiling import parse_windows


@unittest.skipUnless(kwin_env_available(), "testenv indisponível (docker/vgem)")
class ScreensInKWinTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.out = Path(tempfile.mkdtemp(prefix="kubik-screens-"))
        subprocess.run(
            [str(ROOT / "testenv" / "run.sh"), "kubik/package", "tests/scenarios/screens.sh", str(cls.out)],
            cwd=ROOT, check=True, capture_output=True, timeout=300,
            env={**os.environ, "KUBIK_OUTPUTS": "2"},
        )
        cls.log = (cls.out / "kwin.log").read_text(errors="replace")
        cls.w = parse_windows(cls.log)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.out, ignore_errors=True)

    def test_the_app_was_floating(self):
        self.assertIn("flutuante 'Beta': o app não aceita o tile", self.log)
        self.assertEqual(self.w["rebel"]["Beta"], (100, 100, 500, 400))

    def test_tiles_again_on_the_other_screen(self):
        self.assertEqual(self.w["moved"], {"Alpha": (4, 4, 1272, 792), "Beta": (1284, 4, 1272, 792)})

    def test_screen_off_and_on_keeps_everything_tiled(self):
        self.assertIn("SIGNAL screensChanged 1", self.log)
        self.assertEqual(sorted(self.w["off"].values()), [(4, 4, 634, 792), (642, 4, 634, 792)])
        self.assertEqual(self.w["on"], {"Alpha": (4, 4, 1272, 792), "Beta": (1284, 4, 1272, 792)})


if __name__ == "__main__":
    unittest.main()
