from playwright.sync_api import sync_playwright
import subprocess
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--ignore-gpu-blocklist'])
 p=b.new_page(viewport=dict(width=1920,height=1080))
 p.goto('http://127.0.0.1:8138/?still')
 p.wait_for_function('!!window.draw')
 p.locator('footer').evaluate("e=>e.style.display='none'")
 enc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','30','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-movflags','+faststart','Cache-Textured.mp4'],stdin=subprocess.PIPE)
 for i in range(245):
  p.evaluate('draw('+str(i*64/30)+')')
  enc.stdin.write(p.screenshot(type='jpeg',quality=94))
 enc.stdin.close()
 assert enc.wait()==0
 b.close()
