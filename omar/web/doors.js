async () => {
  const payload = await (await fetch("/doors.json")).json();
  const { viewer, state } = omarcs;
  const inch = 0.0254;
  const sample = viewer.game.group.children.find((mesh) => mesh.isMesh && mesh.material.defines?.WORLD && mesh.geometry.attributes.light && !mesh.material.transparent && !mesh.material.userData?.decal && (mesh.geometry.drawRange?.count ?? 0) > 300);
  if (!sample || !payload.doors?.length) return "no doors";
  const Mesh = sample.constructor;
  const Geometry = sample.geometry.constructor;
  const Attribute = sample.geometry.attributes.position.constructor;

  const place = ([x, y, z]) => [y * inch, z * inch, x * inch];
  const sourceOf = (x, y, z) => [z / inch, x / inch, y / inch];
  const yawAt = (door, tick) => {
    const keys = door.keys;
    if (!keys.length) return door.angles[1];
    if (tick <= keys[0][0]) return keys[0][1];
    let lo = 0, hi = keys.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (keys[mid][0] <= tick) lo = mid;
      else hi = mid - 1;
    }
    const next = keys[lo + 1];
    if (!next) return keys[lo][1];
    const u = (tick - keys[lo][0]) / (next[0] - keys[lo][0] || 1);
    return keys[lo][1] + (next[1] - keys[lo][1]) * u;
  };

  const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const readGlb = (buffer) => {
    const view = new DataView(buffer);
    const jsonLen = view.getUint32(12, true);
    const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLen)));
    const binAt = 20 + jsonLen;
    const binLen = view.getUint32(binAt, true);
    const body = buffer.slice(binAt + 8, binAt + 8 + binLen);
    const read = (index) => {
      if (index === undefined) return null;
      const accessor = gltf.accessors[index];
      const source = gltf.bufferViews[accessor.bufferView];
      const Type = ARRAYS[accessor.componentType];
      const width = SIZES[accessor.type];
      const start = (source.byteOffset || 0) + (accessor.byteOffset || 0);
      const packed = width * Type.BYTES_PER_ELEMENT;
      const bytes = new Uint8Array(body);
      if (!source.byteStride || source.byteStride === packed) {
        const aligned = new Type(accessor.count * width);
        aligned.set(new Type(bytes.buffer, bytes.byteOffset + start, accessor.count * width));
        return aligned;
      }
      const out = new Type(accessor.count * width);
      for (let item = 0; item < accessor.count; item++) {
        const from = start + item * source.byteStride;
        out.set(new Type(bytes.buffer, bytes.byteOffset + from, width), item * width);
      }
      return out;
    };
    return { gltf, read };
  };

  const mat4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => {
    const out = mat4();
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return out;
  };
  const fromNode = (node) => {
    if (node.matrix) return node.matrix.slice();
    const t = node.translation || [0, 0, 0];
    const q = node.rotation || [0, 0, 0, 1];
    const s = node.scale || [1, 1, 1];
    const [x, y, z, w] = q;
    const xx = x * x, yy = y * y, zz = z * z;
    const xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
    return [
      (1 - 2 * (yy + zz)) * s[0], (2 * (xy + wz)) * s[0], (2 * (xz - wy)) * s[0], 0,
      (2 * (xy - wz)) * s[1], (1 - 2 * (xx + zz)) * s[1], (2 * (yz + wx)) * s[1], 0,
      (2 * (xz + wy)) * s[2], (2 * (yz - wx)) * s[2], (1 - 2 * (xx + yy)) * s[2], 0,
      t[0], t[1], t[2], 1,
    ];
  };
  const apply = (m, x, y, z) => [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
  // Source2Viewer writes glTF metres as Source (X, Z, -Y). The scene is (Y, Z, X).
  const toScene = (x, y, z) => [-z, y, x];
  const packNormal = (x, y, z) => {
    const length = Math.hypot(x, y, z) || 1;
    return [x, y, z].map((value) => Math.max(-32767, Math.min(32767, Math.round((value / length) * 32767))));
  };
  const fill = (count, width, value, Type, normalized = false) => {
    const data = new Type(count * width);
    data.fill(value);
    return new Attribute(data, width, normalized);
  };

  const insideClosed = (door, sx, sy, sz) => {
    const yaw = (door.angles[1] || 0) * Math.PI / 180;
    const c = Math.cos(-yaw), s = Math.sin(-yaw);
    const dx = sx - door.origin[0], dy = sy - door.origin[1], dz = sz - door.origin[2];
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    const pad = 2;
    return lx >= door.bounds.low[0] - pad && lx <= door.bounds.high[0] + pad
      && ly >= door.bounds.low[1] - pad && ly <= door.bounds.high[1] + pad
      && dz >= door.bounds.low[2] - pad && dz <= door.bounds.high[2] + pad;
  };

  const bakedDoor = (door) => {
    const found = [];
    for (const mesh of viewer.game.group.children) {
      const pos = mesh.geometry?.attributes?.position;
      const index = mesh.geometry?.index;
      if (!pos || !index || !mesh.material?.defines?.WORLD) continue;
      const start = mesh.geometry.drawRange.start || 0;
      const count = mesh.geometry.drawRange.count;
      if (!Number.isFinite(count) || count <= 0) continue;
      const seen = new Set();
      for (let i = start; i < start + count; i++) {
        const id = index.getX(i);
        if (seen.has(id)) continue;
        seen.add(id);
        const src = sourceOf(pos.getX(id), pos.getY(id), pos.getZ(id));
        if (!insideClosed(door, src[0], src[1], src[2])) continue;
        const light = mesh.geometry.attributes.light;
        const uv2 = mesh.geometry.attributes.uv2;
        const paint = mesh.geometry.attributes.paint;
        const shade = mesh.geometry.attributes.shade;
        found.push({
          x: pos.getX(id), y: pos.getY(id), z: pos.getZ(id),
          light: light ? [light.getX(id), light.getY(id)] : [1, 1],
          uv2: uv2 ? [uv2.getX(id), uv2.getY(id)] : [0, 0],
          paint: paint ? [paint.getX(id), paint.getY(id), paint.getZ(id), paint.getW(id)] : [1, 1, 1, 1],
          shade: shade ? [shade.getX(id), shade.getY(id), shade.getZ(id), shade.getW(id)] : [1, 1, 1, 1],
        });
      }
    }
    return found;
  };

  const cutClosed = (door) => {
    let removed = 0;
    for (const mesh of viewer.game.group.children) {
      const pos = mesh.geometry?.attributes?.position;
      const index = mesh.geometry?.index;
      if (!pos || !index || !mesh.material?.defines?.WORLD) continue;
      const start = mesh.geometry.drawRange.start || 0;
      const count = mesh.geometry.drawRange.count;
      if (!Number.isFinite(count) || count <= 0) continue;
      const copy = index.array.slice();
      let hit = false;
      for (let i = start; i + 2 < start + count; i += 3) {
        const ids = [copy[i], copy[i + 1], copy[i + 2]];
        const inside = ids.every((id) => {
          const src = sourceOf(pos.getX(id), pos.getY(id), pos.getZ(id));
          return insideClosed(door, src[0], src[1], src[2]);
        });
        if (!inside) continue;
        copy[i] = copy[i + 1] = copy[i + 2] = ids[0];
        hit = true;
        removed++;
      }
      if (hit) mesh.geometry.setIndex(new Attribute(copy, 1));
    }
    return removed;
  };

  const nearest = (baked, x, y, z) => {
    let best = baked[0], dist = Infinity;
    for (const point of baked) {
      const d = (point.x - x) ** 2 + (point.y - y) ** 2 + (point.z - z) ** 2;
      if (d < dist) {
        dist = d;
        best = point;
      }
    }
    return best;
  };

  const doorMaterial = async (door) => {
    const material = viewer.game.shadow.material.clone();
    const rgb = (door.tint || [255, 255, 255]).map((value) => Math.max(0, Math.min(255, value)) / 255);
    material.color.setRGB(rgb[0], rgb[1], rgb[2]);
    material.side = 2;
    material.toneMapped = false;
    const image = new Image();
    image.src = "/door/painted_concrete_001_color_psd_741d561b.png";
    await image.decode();
    const sampleMap = sample.material.uniforms?.tColor?.value || sample.material.uniforms?.tShadow?.value;
    if (sampleMap) {
      const map = new sampleMap.constructor(image);
      map.needsUpdate = true;
      map.colorSpace = sampleMap.colorSpace;
      map.flipY = false;
      material.map = map;
    }
    return material;
  };

  const build = async (door, baked) => {
    const buffer = await (await fetch(door.modelUrl)).arrayBuffer();
    const { gltf, read } = readGlb(buffer);
    const hinge = place(door.origin);
    let local = null;
    let normals = null;
    let frames = null;
    let uv = null;
    let indexData = null;
    const walk = (index, parent) => {
      const node = gltf.nodes[index];
      const world = mul(parent, fromNode(node));
      if (node.mesh !== undefined) {
        const primitive = gltf.meshes[node.mesh].primitives[0];
        const position = read(primitive.attributes.POSITION);
        const normal = read(primitive.attributes.NORMAL);
        const tangent = read(primitive.attributes.TANGENT);
        uv = read(primitive.attributes.TEXCOORD_0);
        indexData = read(primitive.indices);
        local = new Float32Array(position.length);
        normals = new Int16Array(position.length);
        frames = new Int16Array((position.length / 3) * 4);
        for (let i = 0, v = 0; i < position.length; i += 3, v++) {
          const point = apply(world, position[i], position[i + 1], position[i + 2]);
          const scene = toScene(point[0], point[1], point[2]);
          local[i] = scene[0];
          local[i + 1] = scene[1];
          local[i + 2] = scene[2];
          if (normal) {
            const n = toScene(normal[i], normal[i + 1], normal[i + 2]);
            normals.set(packNormal(n[0], n[1], n[2]), i);
          } else {
            normals.set([0, 32767, 0], i);
          }
          if (tangent) {
            const t = toScene(tangent[v * 4], tangent[v * 4 + 1], tangent[v * 4 + 2]);
            frames.set(packNormal(t[0], t[1], t[2]), v * 4);
            frames[v * 4 + 3] = Math.round((tangent[v * 4 + 3] || 1) * 32767);
          } else {
            frames.set([32767, 0, 0, 32767], v * 4);
          }
        }
      }
      for (const child of node.children || []) walk(child, world);
    };
    for (const index of gltf.scenes[gltf.scene || 0].nodes) walk(index, mat4());
    const count = local.length / 3;
    const geometry = new Geometry();
    const position = new Float32Array(local.length);
    geometry.setAttribute("position", new Attribute(position, 3));
    if (uv) geometry.setAttribute("uv", new Attribute(uv, 2));
    geometry.setAttribute("uv2", fill(count, 2, 0, Float32Array));
    geometry.setAttribute("normal", new Attribute(normals.slice(), 3, true));
    geometry.setAttribute("frame", new Attribute(frames, 4, true));
    geometry.setAttribute("light", fill(count, 2, 0, Float32Array));
    geometry.setAttribute("paint", fill(count, 4, 1, Float32Array));
    geometry.setAttribute("shade", fill(count, 4, 1, Float32Array));
    const tint = new Float32Array(count * 4);
    const rgb = (door.tint || [255, 255, 255]).map((value) => Math.max(0, Math.min(255, value)) / 255);
    for (let i = 0; i < count; i++) tint.set([rgb[0], rgb[1], rgb[2], 1], i * 4);
    geometry.setAttribute("tint", new Attribute(tint, 4));
    const indices = indexData instanceof Uint32Array ? indexData : Uint32Array.from(indexData);
    geometry.setIndex(new Attribute(indices, 1));
    const material = await doorMaterial(door);
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.matrixWorld.identity();
    mesh.matrixWorldNeedsUpdate = false;
    mesh.onBeforeRender = () => {
      mesh.visible = true;
    };
    mesh.userData.around = sample.userData.around;
    viewer.scene.add(mesh);
    return { door, mesh, local, normals, hinge, position, baked };
  };

  const moved = [];
  let cut = 0;
  let bakedCount = 0;
  for (const door of payload.doors) {
    if (!door.modelUrl) continue;
    const baked = bakedDoor(door);
    bakedCount += baked.length;
    cut += cutClosed(door);
    moved.push(await build(door, baked));
  }

  const pose = () => {
    const tick = viewer.tick ?? state.tick;
    for (const item of moved) {
      const yaw = yawAt(item.door, tick) * Math.PI / 180;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const { local, normals, hinge, position, baked, mesh } = item;
      const normalAttr = mesh.geometry.attributes.normal;
      const light = mesh.geometry.attributes.light;
      const uv2 = mesh.geometry.attributes.uv2;
      const paint = mesh.geometry.attributes.paint;
      const shade = mesh.geometry.attributes.shade;
      for (let i = 0, v = 0; i < local.length; i += 3, v++) {
        const x = local[i], y = local[i + 1], z = local[i + 2];
        // rotation.y = Source yaw: scene +Z turns toward +X.
        position[i] = hinge[0] + x * c + z * s;
        position[i + 1] = hinge[1] + y;
        position[i + 2] = hinge[2] - x * s + z * c;
        const nx = normals[i] / 32767, ny = normals[i + 1] / 32767, nz = normals[i + 2] / 32767;
        normalAttr.setXYZ(v, nx * c + nz * s, ny, -nx * s + nz * c);
        if (baked.length) {
          const closedX = hinge[0] + x, closedZ = hinge[2] + z;
          const lit = nearest(baked, closedX, hinge[1] + y, closedZ);
          light.setXY(v, lit.light[0], lit.light[1]);
          uv2.setXY(v, lit.uv2[0], lit.uv2[1]);
          paint.setXYZW(v, lit.paint[0], lit.paint[1], lit.paint[2], lit.paint[3]);
          shade.setXYZW(v, lit.shade[0], lit.shade[1], lit.shade[2], lit.shade[3]);
        }
      }
      mesh.geometry.attributes.position.needsUpdate = true;
      normalAttr.needsUpdate = true;
      light.needsUpdate = true;
      uv2.needsUpdate = true;
      paint.needsUpdate = true;
      shade.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
      mesh.visible = true;
      mesh.matrixWorld.identity();
    }
  };
  pose();
  const previous = viewer.onFrame;
  viewer.onFrame = (now) => {
    previous?.(now);
    pose();
  };
  const summary = moved.map((item) => `${item.door.model.split("/").pop()}@${item.door.origin.join(",")}`).join(" ");
  window.cacheDoors = () => {
    pose();
    const tick = viewer.tick ?? state.tick;
    return moved.map((item) => {
      const box = { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] };
      for (let i = 0; i < item.position.length; i += 3) {
        for (let axis = 0; axis < 3; axis++) {
          box.low[axis] = Math.min(box.low[axis], item.position[i + axis]);
          box.high[axis] = Math.max(box.high[axis], item.position[i + axis]);
        }
      }
      return {
        yaw: yawAt(item.door, tick),
        verts: item.local.length / 3,
        baked: item.baked.length,
        cut,
        sample: Array.from(item.position.slice(0, 3)),
        box,
        visible: item.mesh.visible,
        parent: item.mesh.parent === viewer.scene,
      };
    });
  };
  console.log("Doors", summary, "baked", bakedCount, "cut", cut);
  return summary;
}
