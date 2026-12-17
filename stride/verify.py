"""Run against the served Stride URL, including its trailing slash."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', chromium_sandbox=True)
    for width in [320,390,1280]:
        p = browser.new_page(viewport={'width':width,'height':845},has_touch=width<500,is_mobile=width<500)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(5500)
        p.goto(sys.argv[1])
        click=p.tap if width<500 else p.click
        text=p.inner_text
        p.wait_for_selector('#finish')
        assert text('#finish')=='1:55:56'
        for i,t in enumerate(['51:47','1:55:56','4:23:04']):
            click('.targets button:nth-child('+str(i+1)+')')
            assert text('#finish')==t
            click('#tempo')
            assert text('#finish')!=t
            click('#reset')
        p.fill('#time','1432')
        p.fill('#volume','52')
        p.fill('#peak','60')
        t=text('#finish')
        p.fill('#pace','9:00')
        p.fill('#hr','140')
        p.fill('#cad','170')
        assert '1,260 beats' in text('#cost') and '1,530 steps' in text('#cost')
        click('[data-unit=km]')
        assert p.input_value('#pace')=='5:36' and text('#finish')==t
        click('[data-unit=mi]')
        assert p.input_value('#pace')=='9:00'
        click('.targets button:first-child')
        assert text('#timeVal')=='23:52' and text('#vol')=='52 mi' and text('#max')=='60 mi'
        p.fill('#pace','6:00')
        assert 'faster' in text('#comparison')
        click('#reset')
        assert not text('#cost') and not p.input_value('#hr')
        click('[data-unit=km]')
        p.reload()
        p.wait_for_selector('#finish')
        assert 'km' in text('#split')
        assert p.evaluate('document.documentElement.scrollWidth')==width
        for href,field,result in [('sensor.html','hr','sensor'),('linked/','slider3','finish'),('efforts.html','pace','finish')]:
            click('a[href="#research"]')
            click('#research a[href="'+href+'"]')
            p.wait_for_selector('#'+result)
            before=text('#'+result)
            p.press('#'+field,'End')
            assert before!=text('#'+result)
            assert p.evaluate('document.documentElement.scrollWidth')==width
            click('.notice a')
            p.wait_for_selector('#finish')
        assert not errors,errors
        print(width,'passed')
        p.close()
