"""Smoke test using Playwright with Chromium installed."""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in [320,390,1280]:
        p=b.new_page(viewport={'width':width,'height':845})
        p.set_default_timeout(7000)
        p.on('pageerror',lambda e: print(e))
        p.goto(sys.argv[1])
        p.wait_for_selector('#finish')
        p.screenshot(path='/tmp/race'+str(width)+'.jpg')
        for i in range(4):
            p.locator('.targets button').nth(i).click()
            initial=p.inner_text('#finish')
            p.click('#tempo')
            assert initial!=p.inner_text('#finish')
            p.click('#reset')
            t=p.inner_text('#finish')
            p.click('[data-unit=km]')
            assert t==p.inner_text('#finish') and 'km' in p.inner_text('#sensor')
            p.click('[data-unit=mi]')
            assert p.evaluate('document.documentElement.scrollWidth')==width
        for field in ['hr','cad']:
            before=p.inner_text('#sensor')
            p.locator('#'+field).press('ArrowRight')
            assert p.inner_text('#sensor')!=before and p.inner_text('#finish')==t
        print(width,t,p.inner_text('#sensor'))
        p.close()
