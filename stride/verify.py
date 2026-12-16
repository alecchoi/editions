"""Run with Playwright and Chromium. Pass the deployed URL or a local server."""
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [320,390,1280]:
        p=browser.new_page(viewport={'width':width,'height':844})
        p.set_default_timeout(7000)
        p.on('pageerror',lambda e: print(e))
        p.goto(sys.argv[1])
        p.wait_for_selector('#finish')
        for i,count in enumerate(['1,405','2,260','1,160']):
            p.locator('.hero button').nth(i).click()
            assert p.inner_text('#size')==count
            p.locator('#pace').fill('365')
            p.locator('#bars button').first.click()
            expected=p.inner_text('#finish')
            for unit in ['km','mi']:
                p.click('[data-unit='+unit+']')
                assert p.inner_text('#finish')==expected
                for field in ['v','p','l','split','week']:
                    assert unit in p.inner_text('#'+field)
                assert p.evaluate('document.documentElement.scrollWidth')==width
            p.click('#reset')
            assert p.inner_text('#finish')!=expected
        p.click('[data-unit=km]')
        p.reload()
        p.wait_for_selector('#finish')
        assert 'km' in p.inner_text('#split')
        print(width,p.inner_text('#split'),p.inner_text('#coverage'))
        p.screenshot(path='/tmp/stride'+str(width)+'.jpg')
        p.close()
