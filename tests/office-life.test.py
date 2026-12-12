"""Optional WebGL smoke tests: python3 tests/office-life.test.py (Playwright Chromium)."""
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipUnless(sync_playwright, 'Requires Playwright Chromium')
class LiveOffice(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        if not Path(pw.chromium.executable_path).exists():
            raise unittest.SkipTest('Chromium not installed')
        cls.browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        cls.addClassCleanup(cls.browser.close)
        handler = partial(LocalFiles, directory=str(Path(__file__).resolve().parents[1]))
        server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.url = 'http://127.0.0.1:%s/' % server.server_port

    def open(self, route, width, reduced=False):
        self.errors = []
        self.page = self.browser.new_page(viewport={'width': width, 'height': 850},
                                          reduced_motion='reduce' if reduced else 'no-preference')
        self.addCleanup(self.page.close)
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.goto(self.url + route, wait_until='domcontentloaded')
        if reduced:
            self.page.locator('#live-start').wait_for(state='visible')
            self.assertEqual(self.page.locator('#screen iframe').count(), 0)
            self.page.locator('#live-start').click()
        iframe = self.page.wait_for_selector('#screen iframe:not([data-starting])')
        self.frame = iframe.content_frame()
        self.visit = self.frame.locator('#officeVisit')
        self.visit.wait_for(state='visible')
        self.pause = self.frame.locator('#officePause')
        self.shot = self.frame.locator('#officeShot')
        self.assertTrue(self.frame.eval_on_selector('#officeTools', 'el => el.scrollWidth <= el.clientWidth'))

    def test_tour_pause_and_manual_takeover(self):
        self.open('oficina.html#team', 1400)
        self.assertEqual(self.visit.inner_text(), 'Visita guiada')
        self.visit.click()
        self.shot.wait_for(state='visible')
        self.frame.wait_for_function(
            "s => document.querySelector('#officeShot').innerText !== s",
            arg=self.shot.inner_text(), timeout=25000)
        self.pause.click()
        clock = 'NOVAIX_SCENE().live.time'
        frozen = self.frame.evaluate(clock)
        self.visit.click()
        self.visit.click()
        self.assertEqual(self.frame.evaluate(clock), frozen)
        self.assertTrue(self.frame.evaluate('NOVAIX_SCENE().paused'))
        self.pause.click()
        self.frame.wait_for_function('t => NOVAIX_SCENE().live.time > t', arg=frozen)
        for i, name in enumerate(self.frame.evaluate('NOVAIX_SCENE().agents')):
            self.frame.locator('#meetWho').select_option(str(i))
            self.assertTrue(self.shot.is_hidden())
            self.assertEqual(self.frame.locator('#liveLabelName').inner_text(), name)
        self.frame.locator('#liveLabelClose').click()
        self.assertIsNone(self.frame.evaluate('NOVAIX_SCENE().live.selected'))
        self.assertEqual(self.errors, [])

    def test_mobile_starts_paused_and_keeps_lightweight_mode(self):
        self.open('en/office.html#team', 390, reduced=True)
        self.assertEqual(self.visit.inner_text(), 'Guided tour')
        self.visit.click()
        self.assertTrue(self.shot.is_visible())
        self.assertTrue(self.frame.evaluate('NOVAIX_SCENE().paused'))
        self.assertEqual(self.frame.evaluate('NOVAIX_SCENE().live.time'), 0)
        self.visit.press('Escape')
        self.assertTrue(self.shot.is_hidden())
        self.page.locator('#view-toggle').click()
        self.assertEqual(self.page.locator('#screen iframe').count(), 0)
        self.assertTrue(self.page.locator('#still').is_visible())
        self.assertEqual(self.errors, [])


if __name__ == '__main__':
    unittest.main()
