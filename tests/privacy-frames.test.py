"""Browser contract: offline fixtures only, no vendor or analytics traffic."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


def fixture(route):
    url = urlsplit(route.request.url)
    if url.hostname == "site.test":
        path = (root / url.path.lstrip("/")).resolve()
        if path.is_relative_to(root) and path.suffix in {".js", ".css", ".html"} and path.is_file():
            return route.fulfill(path=path)
    elif url.hostname in ("www.googletagmanager.com", "connect.facebook.net"):
        return route.fulfill(content_type="text/javascript", body="window.vendorFixture = true")
    elif url.hostname == "calendly.com":
        return route.fulfill(content_type="text/html", body="<title>Mock calendar</title>")
    return route.abort()


def check():
    pages = [p for d in (root, root/"en") for p in d.glob("*.html") if "calendly-inline-widget" in p.read_text()]
    assert len(pages) >= 30
    for p in pages:
        assert "privacy-frames.js" in p.read_text() and "widget.js" not in p.read_text()
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for name in ("index.html", "en/capacidades.html", "landing-facebook.html", "en/landing-talleres.html", "landing-academias.html"):
            page = browser.new_page()
            page.route("**/*", fixture)
            page.set_default_timeout(4000)
            page.goto("https://site.test/" + name, wait_until="domcontentloaded")
            assert not page.locator("iframe[title=Analytics]").count()
            if "facebook" in name or "index" in name or "capacidades" in name:
                page.locator("#cookie-accept").evaluate("btn=>btn.click()")
                meter = page.locator("iframe[title=Analytics]")
                assert meter.get_attribute("sandbox") == "allow-scripts"
                child = meter.element_handle().content_frame()
                child.wait_for_function("window.vendorFixture === true")
                assert child.evaluate("window.origin") == "null"
                assert not page.evaluate("!!window.vendorFixture")
            page.locator("[data-calendly-open]").first.evaluate("btn=>btn.click()")
            frame = page.locator(".calendly-inline-widget iframe")
            assert frame.get_attribute("src").startswith("https://calendly.com/novaix-assist/30min?")
            assert frame.get_attribute("referrerpolicy") == "no-referrer"
            page.close()
        browser.close()
    print(len(pages), "pages checked; 5 offline browser journeys passed")


if __name__ == "__main__":
    check()
