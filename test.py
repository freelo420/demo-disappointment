from playwright.sync_api import sync_playwright
import subprocess,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
 p=b.new_page(viewport=dict(width=800,height=450))
 p.on('pageerror',lambda e: print(e))
 p.goto('http://127.0.0.1:8138/?still')
 p.wait_for_function('!!window.draw',timeout=20000)
 for i in [0,237,402,497]:
  p.evaluate('draw('+str(i)+')')
  p.screenshot(path='lit-'+str(i)+'.jpg')
 b.close()
