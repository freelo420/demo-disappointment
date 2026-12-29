from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
 p=b.new_page(viewport=dict(width=960,height=540))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
 p.set_default_timeout(4000)
 p.goto('http://127.0.0.1:8138/')
 p.wait_for_function('!!window.draw')
 p.locator('#play').click()
 assert p.locator('#play').inner_text()=='Play'
 p.locator('#seek').focus()
 p.keyboard.press('End')
 assert p.locator('#feed div').count()==2  # first event has expired
 p.locator('#xr').click()
 assert p.locator('#xr').inner_text()=='X-ray on'
 p.locator('#speed').select_option('.5')
 p.locator('#play').click()
 print(errors)
 p.wait_for_function('Number(document.querySelector("#seek").value)<500')
 print('playback, seek, kill feed, X-ray and speed passed',errors)
 assert not errors
 b.close()
