"""Screenshot the clip door closed and open."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).parent)
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from doors import clip, demo_path

spec = clip()
game = Path(r"CS2_GAME")
demo = demo_path(spec["demo"])
start, end, rid, steam, map_name = spec["start"], spec["end"], spec["round"], spec["steamId"], spec["map"]

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True, args=["--mute-audio"])
    page = browser.new_page(viewport=dict(width=1280, height=720))
    page.on("console", lambda m: print("console", m.type, m.text[:500], flush=True) if m.type in ("error", "warning") or m.text.startswith("Doors") else None)
    page.on("pageerror", lambda e: print("error", str(e)[:500], flush=True))
    page.goto("http://127.0.0.1:8139/")
    page.wait_for_timeout(900)
    page.evaluate("""()=>{window.archives=[];window.pick=document.createElement('input');pick.type='file';pick.multiple=true;pick.hidden=true;document.body.append(pick)}""")
    for folder, pattern in [("csgo", "pak01*.vpk"), ("core", "pak01*.vpk"), ("csgo/maps", f"{map_name}.vpk"), (f"csgo/maps/prefabs/{map_name}", "*.vpk")]:
        files = list((game / folder).glob(pattern))
        if not files:
            continue
        page.locator("input[type=file]").last.set_input_files(files)
        page.evaluate("""folder=>{for(let f of pick.files){Object.defineProperty(f,'webkitRelativePath',{value:'game/'+folder+'/'+f.name});archives.push(f)}}""", folder)
    page.evaluate("()=>localReplay.gameFromFiles(archives)")
    page.locator("input[type=file]").last.set_input_files(demo)
    page.evaluate("""async([id,round,start])=>{let m=await localReplay.addDemo(pick.files[0],()=>{});await localReplay.seeAs(m.id,id);location.hash='#/match/'+m.id+'/round/'+round+'/'+start+'/'+id}""", [steam, rid, start])
    for i in range(90):
        page.wait_for_timeout(1500)
        if page.evaluate("!!window.omarcs?.state.playing"):
            break
    else:
        raise SystemExit("viewer not ready")
    page.evaluate("omarcs.state.playing=false")
    page.evaluate(Path("pov.js").read_text(encoding="utf8"))
    print("doors", page.evaluate(Path("doors.js").read_text(encoding="utf8")), flush=True)
    for tick, name in ((start + 237, "closed"), (73670, "swing"), (end - 25, "open")):
        page.evaluate("t=>omarcs.seek(t)", tick)
        page.wait_for_timeout(900)
        print(name, tick, page.evaluate("()=>window.cacheDoors?.()"), flush=True)
        page.screenshot(path=f"door-{name}.jpg", quality=92)
    browser.close()
