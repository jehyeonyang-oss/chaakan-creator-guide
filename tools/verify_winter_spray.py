"""Verify companion guides with isolated headless Chromium, never user browsers."""
import argparse
import functools
import http.server
import json
import re
import tempfile
import threading
from pathlib import Path
from urllib.parse import unquote, urlsplit

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
from build_winter_spray import PRODUCTS, ROOT, scene


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (ConnectionResetError, BrokenPipeError):
            pass  # Chromium cancels media downloads when navigating to the next guide.


def without_timing(value):
    return re.sub(r'(<div class="time">.*?<span>).*?(</span>)', r'\1\2', value, count=1, flags=re.S)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    args = parser.parse_args()
    for slug in PRODUCTS:
        folder = ROOT / 'winter-guide' / slug
        original = (folder / 'index.html').read_text(encoding='utf-8')
        variant = (folder / 'spray.html').read_text(encoding='utf-8')
        for number in (3, 4, 5):
            assert without_timing(scene(original, number)) == without_timing(scene(variant, number)), (slug, number)
        soup = BeautifulSoup(variant, 'html.parser')
        for tag in soup.select('[src], [poster], link[href], a[href]'):
            for attr in ('src', 'poster', 'href'):
                value = tag.get(attr)
                if not value:
                    continue
                parts = urlsplit(value)
                if parts.scheme or parts.netloc:
                    continue
                if parts.path:
                    assert (folder / unquote(parts.path)).resolve().exists(), (slug, value)
                elif parts.fragment:
                    assert soup.find(id=parts.fragment), (slug, value)
        assert len(soup.select('section[id^="st"]')) == 6
        assert '2~3벌' not in soup.get_text()
        assert '할인코드' not in soup.get_text()
        assert '7cm' not in soup.get_text()
    server = None
    if args.live:
        base = 'https://jehyeonyang-oss.github.io/chaakan-creator-guide'
    else:
        handler = functools.partial(QuietHandler, directory=str(ROOT))
        server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}'
    output = Path(tempfile.mkdtemp(prefix='winter-spray-'))
    report, errors = [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        for slug, name in PRODUCTS.items():
            url = f'{base}/winter-guide/{slug}/spray.html'
            response = page.goto(url, wait_until='networkidle')
            assert response.status == 200, (url, response.status)
            assert page.title() == f'{name} + 방수스프레이 촬영 가이드'
            page.wait_for_function('Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)')
            page.wait_for_function('Array.from(document.querySelectorAll("video")).every(v=>v.readyState>=1 && !v.error)', timeout=60000)
            for selector in ('#st1 video', '#st2 video', '#st6 video'):
                for video in page.locator(selector).all():
                    video.scroll_into_view_if_needed()
                    video.evaluate('(v)=>v.play()')
                    try:
                        page.wait_for_function('(v)=>v.currentTime>0', arg=video.element_handle())
                    except Exception:
                        print(video.evaluate('(v)=>({src:v.currentSrc,ready:v.readyState,time:v.currentTime,paused:v.paused,error:v.error?.message})'), flush=True)
                        raise
                    video.evaluate('(v)=>v.pause()')
            for width in (1280, 390):
                page.set_viewport_size({'width': width, 'height': 900})
                assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'), (slug, width)
                page.locator('a[href="#st2"]').click()
                assert page.evaluate('location.hash') == '#st2'
                page.locator('#st5 details').evaluate('(d)=>d.open=true')
                page.locator('.checks input').first.check()
                assert page.locator('.checks input').first.is_checked()
                if slug == 'college':
                    page.evaluate('scrollTo(0,0)')
                    page.screenshot(path=str(output / f'{width}-top.png'))
                    page.locator('#st2').screenshot(path=str(output / f'{width}-scene2.png'))
                    page.locator('#st6').screenshot(path=str(output / f'{width}-ending.png'))
                report.append({'product': slug, 'width': width, 'status': response.status, 'videos': page.locator('video').count(), 'overflow': False})
            page.locator('.guide-version a').click()
            assert page.title() == f'{name} 촬영 가이드'
            page.locator('.guide-version a').click()
            assert page.title() == f'{name} + 방수스프레이 촬영 가이드'
        browser.close()
    if server:
        server.shutdown()
    assert not errors, errors
    print(json.dumps({'live': args.live, 'checks': report, 'preservedScenes': 12, 'pageErrors': errors, 'screenshots': str(output)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
