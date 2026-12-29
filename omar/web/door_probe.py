"""Load the clip viewer and print where the door model sits."""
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

PROBE = r"""
() => {
  const { viewer } = omarcs;
  const mesh = [...viewer.scene.children, ...viewer.game.group.children].find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
  if (!mesh) return { error: "no mesh", scene: viewer.scene.children.length, group: viewer.game.group.children.length };
  const renderer = viewer.renderer;
  renderer.info.autoReset = false;
  renderer.info.reset();
  mesh.visible = false;
  viewer.game.render(viewer.scene, viewer.camera, null, viewer.camera.position);
  const hidden = renderer.info.render.triangles;
  renderer.info.reset();
  mesh.visible = true;
  viewer.game.render(viewer.scene, viewer.camera, null, viewer.camera.position);
  const shown = renderer.info.render.triangles;
  renderer.info.autoReset = true;
  const canvas = renderer.domElement;
  const gl = renderer.getContext();
  const pixels = new Uint8Array(4);
  gl.readPixels(Math.floor(canvas.width * 0.42), Math.floor(canvas.height * 0.48), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const pos = mesh.geometry.attributes.position;
  return {
    doors: window.cacheDoors?.(),
    visible: mesh.visible,
    parent: mesh.parent === viewer.scene ? "scene" : mesh.parent === viewer.game.group ? "group" : mesh.parent?.type,
    matrixAutoUpdate: mesh.matrixAutoUpdate,
    matrix: mesh.matrixWorld.elements.slice(12, 15),
    cameraLayers: viewer.camera.layers.mask,
    meshLayers: mesh.layers.mask,
    triangles: { hidden, shown, delta: shown - hidden },
    sample: [pos.getX(0), pos.getY(0), pos.getZ(0)],
    indexCount: mesh.geometry.index?.count,
    material: mesh.material.name || mesh.material.type,
    world: !!(mesh.material.defines && mesh.material.defines.WORLD),
    side: mesh.material.side,
    camera: viewer.camera.position.toArray(),
    pixel: Array.from(pixels),
    programs: renderer.info.programs?.length,
    projected: (() => {
      const box = window.cacheDoors()[0].box;
      const corners = [];
      for (const x of [box.low[0], box.high[0]]) for (const y of [box.low[1], box.high[1]]) for (const z of [box.low[2], box.high[2]]) {
        const point = viewer.camera.position.clone().set(x, y, z).project(viewer.camera);
        corners.push([+point.x.toFixed(3), +point.y.toFixed(3), +point.z.toFixed(3)]);
      }
      return corners;
    })(),
    alphaTest: !!mesh.material.defines?.ALPHA_TEST,
    depthTest: mesh.material.depthTest,
  };
}
"""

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
    for tick in (start + 237, end - 25):
        page.evaluate("t=>omarcs.seek(t)", tick)
        page.wait_for_timeout(800)
        print("tick", tick, page.evaluate(PROBE), flush=True)
        page.evaluate("() => { omarcs.viewer.running = false; }")
        page.screenshot(path=f"probe-{tick}.jpg", quality=90)
        page.evaluate("""() => {
          const mesh = omarcs.viewer.scene.children.find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
          mesh.material.depthTest = false;
          mesh.material.depthWrite = false;
          mesh.renderOrder = 10;
          omarcs.viewer.game.render(omarcs.viewer.scene, omarcs.viewer.camera, null, omarcs.viewer.camera.position);
        }""")
        page.screenshot(path=f"probe-nodepth-{tick}.jpg", quality=90)
        page.evaluate("""() => {
          const viewer = omarcs.viewer;
          const mesh = viewer.scene.children.find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
          mesh.userData.saved = mesh.material;
          mesh.material = viewer.game.shadow.material;
          mesh.material.depthTest = false;
          viewer.game.render(viewer.scene, viewer.camera, null, viewer.camera.position);
        }""")
        page.screenshot(path=f"probe-basic-{tick}.jpg", quality=90)
        print("underpass", tick, page.evaluate("""() => {
          const viewer = omarcs.viewer;
          const hits = [];
          const point = viewer.camera.position.clone();
          for (const mesh of viewer.game.group.children) {
            const pos = mesh.geometry?.attributes?.position;
            if (!pos) continue;
            const start = mesh.geometry.drawRange.start || 0;
            const count = Math.min(mesh.geometry.drawRange.count || 0, 4000);
            const index = mesh.geometry.index;
            for (let i = 0; i < count; i += 12) {
              const at = index ? index.getX(start + i) : start + i;
              point.set(pos.getX(at), pos.getY(at), pos.getZ(at)).project(viewer.camera);
              const px = ((point.x + 1) / 2) * 1280, py = ((1 - point.y) / 2) * 720;
              if (py > 340 && py < 520 && point.z < 1 && ((px > 180 && px < 300) || (px > 450 && px < 640))) hits.push([pos.getX(at), pos.getY(at), pos.getZ(at), px, py, px < 300 ? "left" : "under"]);
            }
          }
          const pack = (name) => {
            const rows = hits.filter((row) => row[5] === name);
            if (!rows.length) return { hits: 0 };
            const mid = rows[Math.floor(rows.length / 2)];
            return { hits: rows.length, sample: mid, source: [mid[2] / 0.0254, mid[0] / 0.0254, mid[1] / 0.0254] };
          };
          return { left: pack("left"), under: pack("under") };
        }"""), flush=True)
        print("hinge", tick, page.evaluate("""() => {
          const viewer = omarcs.viewer;
          const mesh = viewer.scene.children.find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
          const hinge = [51.968, 42.875, 5.182];
          const pos = mesh.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) pos.setXYZ(i, hinge[0] + (i % 2) * 1.6, hinge[1] + ((i / 2) % 2) * 1.6, hinge[2]);
          pos.needsUpdate = true;
          mesh.material = viewer.game.shadow.material;
          mesh.material.color.set(0xff0000);
          mesh.material.depthTest = false;
          viewer.game.render(viewer.scene, viewer.camera, null, viewer.camera.position);
          const point = viewer.camera.position.clone().set(...hinge).project(viewer.camera);
          return { aspect: viewer.camera.aspect, ndc: point.toArray(), pixel: [((point.x + 1) / 2) * 1280, ((1 - point.y) / 2) * 720] };
        }"""), flush=True)
        page.screenshot(path=f"probe-hinge-{tick}.jpg", quality=90)
        page.evaluate("() => window.cacheDoors()")
        print("quad", tick, page.evaluate("""() => {
          const viewer = omarcs.viewer;
          const mesh = viewer.scene.children.find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
          const pos = mesh.geometry.attributes.position;
          const cam = viewer.camera.position;
          for (let i = 0; i < pos.count; i++) pos.setXYZ(i, cam.x + (i % 2) * 2, cam.y + ((i / 2) % 2) * 2, cam.z + 1.5);
          pos.needsUpdate = true;
          mesh.material = viewer.game.shadow.material;
          mesh.material.depthTest = false;
          mesh.frustumCulled = false;
          mesh.visible = true;
          viewer.game.render(viewer.scene, viewer.camera, null, viewer.camera.position);
          return { cam: cam.toArray(), first: [pos.getX(0), pos.getY(0), pos.getZ(0)], material: mesh.material.type, visible: mesh.visible };
        }"""), flush=True)
        page.screenshot(path=f"probe-quad-{tick}.jpg", quality=90)
        page.evaluate("""() => {
          const mesh = omarcs.viewer.scene.children.find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
          mesh.material = mesh.userData.saved;
        }""")
        page.evaluate("""() => {
          const mesh = omarcs.viewer.scene.children.find((node) => node.isMesh && node.geometry?.attributes?.position?.count === 1113);
          mesh.material.depthTest = true;
          mesh.material.depthWrite = true;
          mesh.renderOrder = 0;
          omarcs.viewer.running = true;
          omarcs.viewer.loop(performance.now());
        }""")
    browser.close()
