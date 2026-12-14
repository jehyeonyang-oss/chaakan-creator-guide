"""Create companion spray guides; retain each product's scenes 3–5 content."""
import re
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
PRODUCTS = {'college': '컬리지', 'chloe': '클로이', 'foven': '포븐', 'citron': '시트롱'}
SWITCH = '<p class="hint guide-version"><a href="spray.html">방수스프레이 추가 버전 보기 →</a></p>'


def scene(body, number):
    return re.search(rf'<section class="scene" id="st{number}">.*?</section>', body, re.S)[0]


def thumbnail_examples(body):
    """Return the existing nested copy group without reserializing its HTML."""
    class CopyGroupParser(HTMLParser):
        def __init__(self, source):
            super().__init__(convert_charrefs=False)
            self.source = source
            self.lines = source.splitlines(keepends=True)
            self.depth = 0
            self.groups = []

        def source_offset(self):
            line, column = self.getpos()
            return sum(map(len, self.lines[:line - 1])) + column

        def handle_starttag(self, tag, attrs):
            if tag != 'div':
                return
            if self.depth:
                self.depth += 1
            elif 'thumbnail-copy-added' in dict(attrs).get('class', '').split():
                self.start = self.source_offset()
                self.depth = 1

        def handle_endtag(self, tag):
            if tag == 'div' and self.depth:
                self.depth -= 1
                if not self.depth:
                    end = self.source.index('>', self.source_offset()) + 1
                    self.groups.append(self.source[self.start:end])

    parser = CopyGroupParser(scene(body, 1))
    parser.feed(parser.source)
    parser.close()
    assert not parser.depth and len(parser.groups) <= 1, 'Invalid thumbnail copy group'
    return ''.join(parser.groups)


def video(asset, label, source='Dfgrs-3PbHQ'):
    return f'''<figure><video controls muted playsinline preload="metadata" poster="../../fullmoon-spray/assets/{asset}.jpg" src="../../fullmoon-spray/assets/{asset}.mp4" aria-label="{label}"></video><figcaption>{label} · <a href="https://www.instagram.com/reel/{source}/" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>'''


FIRST = f'''<section class="scene" id="st1">
<div class="time"><i>1</i>물 뿌리기<span>첫 화면 · 약 2~3초</span></div>
<h2>신발에 물이 닿는 순간으로 시작해 주세요</h2>
<div class="layout"><div class="media single">{video('hook_water', '예시 영상 · 신발 표면과 물방울을 크게')}</div>
<div class="instructions"><div class="thumbnail-style-note" style="margin:16px 0;padding:14px 16px;border-left:3px solid #888;background:#f5f6f7;color:#242424;font-size:14px;line-height:1.8;overflow-wrap:anywhere"><strong>썸네일·첫 화면 안내</strong><br/>평소 자주 쓰시는 폰트·글자 크기·색상이 있다면 그대로 사용하셔도 괜찮아요.<br/>텍스트는 예시처럼 꼭 가운데에 넣지 않으셔도 돼요.<br/>따로 하고 싶은 멘트가 있다면 편하게 알려 주세요.</div><p>신발 표면을 가까이 잡고, <b>물이 닿는 순간부터</b> 보여 주세요. 물방울과 신발 표면이 함께 보이게 찍어 주세요.</p>
<span class="label">첫 화면에 표시</span><div class="copy light">스프레이 사용·건조 후</div>
<p class="hint">스프레이를 사용하고 충분히 건조한 뒤 촬영한 물 장면을 영상 맨 앞에 넣어 주세요. 실제로 촬영된 결과를 보여 주시면 돼요.</p></div></div></section>'''

SECOND = f'''<section class="scene" id="st2">
<div class="time"><i>2</i>스프레이 분사 + 비교<span>물 장면 바로 다음 · 약 5~7초</span></div>
<h2>스프레이를 뿌리고, 사용한 쪽과 안 한 쪽을 보여 주세요</h2>
<div class="media pair">{video('spray', '① 용기 앞면 → 분사')}{video('compare_water', '② 사용·미사용 물 비교')}</div>
<div class="instructions"><p><span class="step">분사</span>받은 스프레이의 앞면을 신발 옆에서 잠깐 보여 주세요. <b>같은 한 켤레 중 한쪽에만</b> 제품 안내대로 분사하고 충분히 건조해 주세요.</p>
<p><span class="step">비교</span>사용하지 않은 짝과 사용·건조한 짝을 나란히 놓고, 위에서 두 짝이 함께 보이게 찍어 주세요. 양쪽에 같은 양의 물을 부은 뒤 실제로 보이는 차이를 잠깐 보여 주세요.</p>
<span class="label">비교 화면에 표시</span><div class="copy light">스프레이 미사용 / 스프레이 사용·건조 후</div>
<p class="hint">분사와 비교는 이 장면 안에서 이어 주세요. 그다음은 아래 신은 모습 → 신발 디테일 → 서서·앉아서 보여주는 컷 순서예요.</p></div></section>'''

LAST = f'''<section class="scene" id="st6">
<div class="time"><i>6</i>스프레이로 마무리<span>마지막 2~3초</span></div>
<h2>신발과 스프레이를 함께 보여 주며 끝내 주세요</h2>
<div class="layout"><div class="media single">{video('bottle', '예시 영상 · 신발과 용기 앞면을 함께', 'DB-oZaPxR8j')}</div>
<div class="instructions"><p>신발 옆에 스프레이를 놓거나, 신은 상태에서 스프레이를 들어 <b>두 제품이 함께 보이게</b> 2~3초 찍어 주세요. 마지막에 스프레이 용기 앞면이 잘 보이면 돼요.</p>
<span class="label">댓글 안내 예시</span><div class="copy light">댓글에 ‘○○’ 남겨 주시면<br/>제품 링크 보내드릴게요</div>
<p>댓글 키워드는 담당자와 정한 것으로 써 주세요. 화면 자막이나 고정 댓글로 안내해 주시면 돼요.</p>
<p class="hint">가격·할인·증정 문구는 따로 안내받은 내용이 있을 때 넣어 주세요.</p></div></div></section>'''

CHECKS = [
    '첫 화면이 신발에 물이 닿는 장면이고, ‘스프레이 사용·건조 후’ 표시가 있나요?',
    '2번 장면에 스프레이 용기·분사와 사용·미사용 물 비교가 함께 있나요?',
    '그다음 신은 모습 + 자막(또는 랭킹 캡처) → 신발 디테일로 이어지나요?',
    '서서 보여주는 컷과 앉아서 보여주는 컷이 있나요?',
    '마지막에 신발과 스프레이가 함께 보이고, 정한 댓글 안내가 있나요?',
    '자막이 화면 위아래 끝에 너무 붙지 않았나요? (위 약 10%, 아래 약 20%는 비워 주세요)',
    '상자 열기나 다른 브랜드가 안 나오고, 옷·가방이 신발을 가리지 않나요?',
]


def build():
    for slug, name in PRODUCTS.items():
        folder = ROOT / 'winter-guide' / slug
        original = (folder / 'index.html').read_text(encoding='utf-8')
        body = original.replace(SWITCH, '')
        body = body.replace(f'<title>{name} 촬영 가이드</title>', f'<title>{name} + 방수스프레이 촬영 가이드</title>')
        body = body.replace(f'<mark>{name}</mark> 촬영 가이드', f'<mark>{name} + 방수스프레이</mark><br/>촬영 가이드')
        body = body.replace('아래 6단계 순서로 찍어 주시면 돼요. 컷 전환과 구도는 참고 영상처럼 해 주세요.',
            '물 뿌리기 → 스프레이 분사·비교 → 신은 모습 → 신발 디테일 → 신발 강조 → 스프레이로 마무리해 주세요.')
        body = body.replace('<nav aria-label="바로가기"', '<p class="hint guide-version"><a href="index.html">기본 제품 가이드 보기 →</a></p><nav aria-label="바로가기"', 1)
        body = body.replace('>1 썸네일</a>', '>1 물 뿌리기</a>').replace('>2 인트로</a>', '>2 스프레이·비교</a>').replace('>6 마무리</a>', '>6 스프레이 마무리</a>')
        body = body.replace('인트로에서만 2~3벌을 빠르게 넘기고, 나머지는 1벌이면 충분해요.', '코디는 1벌이면 충분해요.')
        body = body.replace('</header>', '<div class="box"><b>함께 촬영할 제품</b>전달받은 방수스프레이를 준비해 주세요. 분사·마무리 장면에서 용기 앞면이 잘 보이게 찍어 주세요.</div></header>', 1)
        body = body.replace('<b>참고 영상</b>', '<b>신은 모습·신발 강조 컷 참고 영상</b>', 1)
        # Keep product-specific thumbnail examples when replacing the first scene.
        first = FIRST.replace("</div></div></section>", thumbnail_examples(original) + "</div></div></section>", 1)
        for number, replacement in ((1, first), (2, SECOND), (6, LAST)):
            body = body.replace(scene(body, number), replacement)
        # Only timing badges change: keep all instructions, examples and captions in 3–5 intact.
        timings = {3: '스프레이·비교 다음 · 약 3초 · 둘 중 하나', 4: '신은 모습 바로 다음 · 약 2~3초', 5: '컷마다 2~3초'}
        for number, timing in timings.items():
            old = scene(body, number)
            updated, count = re.subn(r'(<div class="time">.*?<span>).*?(</span>)', rf'\g<1>{timing}\2', old, count=1, flags=re.S)
            assert count == 1
            body = body.replace(old, updated)
        body = body.replace('<ol><li>원하시는 색상·사이즈를 알려 주세요.</li>',
            '<ol><li>원하시는 색상·사이즈를 알려 주세요.</li><li>같은 색상의 신발 한 켤레, 전달받은 방수스프레이, 물·투명 컵, 물받이와 닦을 천을 준비해 주세요.</li><li>마른 신발에 환기되는 곳에서 제품 안내대로 사용하고 충분히 건조해 주세요. 작은 부위에서 소재 반응을 먼저 확인해 주세요.</li><li>실제 촬영은 분사 → 건조 → 물 시연 순서예요. 편집할 때 물 장면을 맨 앞에 넣어 주세요.</li>')
        checklist = '<ul class="checks">' + ''.join(f'<li><label><input type="checkbox"/>{text}</label></li>' for text in CHECKS) + '</ul>'
        body, count = re.subn(r'<ul class="checks">.*?</ul>', lambda _: checklist, body, count=1, flags=re.S)
        assert count == 1
        # Wrapping also prevents the inherited timing badges from widening small screens.
        body = body.replace('</style>', '\n.time{flex-wrap:wrap}.time span{white-space:normal}#st2 .media.pair video{aspect-ratio:9/16;object-fit:contain}\n</style>', 1)
        (folder / 'spray.html').write_text(body, encoding='utf-8')
        if SWITCH not in original:
            original = original.replace('<nav aria-label="바로가기"', SWITCH + '<nav aria-label="바로가기"', 1)
            (folder / 'index.html').write_text(original, encoding='utf-8')
        print(f'Created winter-guide/{slug}/spray.html')


if __name__ == '__main__':
    build()
