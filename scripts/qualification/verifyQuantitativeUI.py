"""Exercise the guest survey in a clean browser. No analytics, cloud writes, or consent."""
import json
import re
import sys

from playwright.sync_api import sync_playwright

origin = 'https://dearsince.vercel.app/' if '--live' in sys.argv else 'http://127.0.0.1:4081/'
answers = [
    '대체로 평소와 비슷했어요', '기름기가 거의 느껴지지 않아요', '주로 볼·입 주변이 당겨요',
    '낮에도 다시 당겨요', '바르고 나면 당김 없이 편안해요', '편안하고 따갑지 않아요',
    '사용하는 제품에서 이런 반응이 없어요', '각질·벗겨짐·넓은 붉어짐은 없어요',
    '가격보다 피부에 잘 맞는 게 중요해요', '평소 메이크업은 하지 않아요',
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    page = browser.new_page(locale='ko-KR', service_workers='block')
    page.set_default_timeout(30000)
    page.route('**/*', lambda route: route.continue_() if
               route.request.method == 'GET' and route.request.url.startswith(origin)
               and route.request.resource_type in ('document', 'stylesheet', 'script', 'font')
               else route.abort())
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    response = page.goto(origin)
    assert response.ok and page.url == origin

    def click(label):
        btn = page.get_by_role('button', name=label, exact=isinstance(label,str))
        if btn.count() != 1:
            print(page.locator('body').inner_text()[:800], file=sys.stderr)
        btn.click()

    click('내 피부에 맞는 루틴 받기')
    click('사진 없이 설문 시작')
    for i, answer in enumerate(answers):
        click(answer)
        click('추가 고민 선택' if i == len(answers)-1 else '다음')
    click(re.compile('기본 화장품만 추천받을래요'))
    click('기본 루틴과 추가 관리 보기')
    click('현재 증상 확인 후 함량·pH·시험 근거 비교하기')
    for answer in ['특별한 고민 없이 기본 관리가 궁금해요', '건조하고 당기지만 많이 붉거나 따갑지는 않아요',
                   '지금은 추가하지 않고 상태만 기록하기']:
        click(answer)
        click('내 피부 관리 보기' if answer.startswith('지금은') else '다음')
    click('피부 관리 설문·기록 이어가기')
    region = page.get_by_role('region', name='추가 기본관리 추천')
    confirmation = region.get_by_role('checkbox')
    assert not confirmation.is_checked() and not region.locator('article').count()
    confirmation.check()
    region.locator('article').first.wait_for(timeout=45000)
    cream = region.get_by_role('heading', name='기존 추천과 기본 보습 후보 비교').locator('..')
    def names():
        return cream.locator('article > p:first-child').all_text_contents()
    before = names()
    panel = cream.locator('details').filter(has=page.get_by_text('표시 수치로 동점 후보 정렬',exact=True)).first
    panel.locator('summary').first.click()
    panel.get_by_label('표시 항목').select_option(value='세라마이드엔피')
    for label in ('최솟값', '최댓값'):
        panel.get_by_label(label).fill('0.002')
    panel.get_by_role('button',name='범위 적용').click()
    after = names()
    assert sorted(before) == sorted(after)
    target = next(n for n in after if '티엘스 블랙 빈 세라마이드 크림' in n)
    assert after.index(target) < before.index(target), (before.index(target),after.index(target))
    panel.get_by_role('button',name='초기화').click()
    assert names() == before
    details = region.text_content()
    assert '101.8ppm' in details and '제조사 보습 시험 요약' in details and 'pH 약산성' in details
    count = region.locator('article').count()
    confirmation.uncheck()
    assert not region.locator('article').count() and not errors, errors
    print(json.dumps(dict(url=origin,script=page.locator('script[src*="/static/js/main."]').first.get_attribute('src'),
        candidates=count,creams=len(before),target=target,before=before.index(target)+1,after=after.index(target)+1,
        reset=True,torriden=True,manufacturerSummary=True,phDescription='pH 약산성' in details,
        consent=False),ensure_ascii=False))
    browser.close()
