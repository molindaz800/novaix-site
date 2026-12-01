"""Contract for the lightweight, bilingual entry; no browser, network or scene build."""
import importlib.util
import unittest
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('generator', ROOT / 'scripts/generate-en-pages.py')
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)


class Links(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class EntryTests(unittest.TestCase):
    def test_paired_office_routes_are_not_machine_translated(self):
        for es, en in g.PAIRED_ROUTES.items():
            self.assertNotIn(es, g.PAGES)
            self.assertEqual(g.rewrite_url_for_en(es + '#cases'), en + '#cases')
            self.assertEqual(g.en_url(es), g.BASE_URL + '/en/' + en)
            for loc, route in [('es', es), ('en', en)]:
                home = ROOT / ('en' if loc == 'en' else '.')
                links = Links(home / 'index.html').tags
                self.assertEqual([a.get('href') for t,a in links if t=='a' and a.get('class')=='entry-cta'], [route+'#team'])
                self.assertEqual([a.get('href') for t,a in links if t=='a' and a.get('class')=='entry-team'], [route+'?case=payment'])
                self.assertEqual([a.get('loading') for t,a in links if t=='img' and (a.get('src') or '').endswith('entry-office.webp')], ['lazy'])
                self.assertFalse(any('scene.html' in (a.get('src') or a.get('href') or '') for _,a in links))

    def test_hero_preview_links_to_the_whole_office_without_preloading_motion(self):
        for home, route in [(ROOT, 'oficina.html'), (ROOT/'en', 'office.html')]:
            tags = Links(home/'index.html').tags
            idx = next(i for i, (t, a) in enumerate(tags) if a.get('class') == 'office-peek-link')
            # The planet callout is a sibling after the main copy, inside the hero;
            # keyboard users encounter the headline and main CTA before the preview.
            self.assertGreater(idx, next(i for i, (t,a) in enumerate(tags) if a.get('class') == 'studio-principle'))
            self.assertLess(idx, next(i for i, (t, _) in enumerate(tags) if t == 'main'))
            self.assertEqual(tags[idx][1]['href'], route+'#team')
            film, = [a for t, a in tags if t == 'video' and a.get('class') == 'office-peek-film']
            self.assertNotIn('src', film)
            self.assertEqual(film.get('preload'), 'none')
            self.assertTrue({'muted','loop','playsinline'}.issubset(film))
            self.assertTrue((home/film['poster']).is_file())
            for key in ('data-clip', 'data-alt-clip'):
                self.assertLess((ROOT/film[key].lstrip('/')).stat().st_size, 160_000)
            self.assertTrue(any(t=='button' and a.get('class')=='office-peek-motion' and a.get('aria-label') for t,a in tags))

    def test_sitemap_has_reciprocal_pairs_exactly_once(self):
        root = ElementTree.parse(ROOT / 'sitemap.xml')
        ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9', 'x':'http://www.w3.org/1999/xhtml'}
        for es in g.PAIRED_ROUTES:
            expected = {'es':g.es_url(es), 'en':g.en_url(es), 'x-default':g.es_url(es)}
            for target in (g.es_url(es),g.en_url(es)):
                rows = [e for e in root.findall('s:url',ns) if e.findtext('s:loc',namespaces=ns)==target]
                self.assertEqual(len(rows),1)
                self.assertEqual({e.get('hreflang'):e.get('href') for e in rows[0].findall('x:link',ns)},expected)


if __name__ == '__main__':
    unittest.main()
