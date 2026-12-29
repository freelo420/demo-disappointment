from pathlib import Path
p=Path('omar/web/cache.py')
s=p.read_text().replace('with sync_playwright()',"""predict='--predict' in sys.argv
with sync_playwright()""").replace(" assert p.locator('.povboard",''' if predict:
  print(p.evaluate(Path('prediction.js').read_text(encoding='utf8')),flush=True)
 assert p.locator('.povboard''').replace("path=f'github-{tick}.jpg'","path=f'prediction-{tick}.jpg' if predict else f'github-{tick}.jpg'").replace("'../../donk-Cache-PlayerPOV.mp4'","'../../donk-Cache-Prediction.mp4' if predict else '../../donk-Cache-PlayerPOV.mp4'")
p.write_text(s)
p=Path('omar/web/launch.py')
p.write_text(p.read_text().replace("else '--open'],check","else '--open']+(['--predict'] if '--predict' in sys.argv else []),check"))
Path('Open donk prediction.bat').write_text(Path('Open donk POV.bat').read_text().replace('launch.py','launch.py --predict'))
