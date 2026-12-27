import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Millimetres, with the bayonet at z = 0 and the optics facing +Z.
const tau = Math.PI * 2;
type Surface = THREE.Material;
type Part = THREE.Group;

function metal(color: number, roughness = .32, metalness = .82) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(parent: Part, geometry: THREE.BufferGeometry, material: Surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function block(parent: Part, material: Surface, w: number, h: number, d: number,
  radius: number, x: number, y: number, z: number) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), material, x, y, z);
}

function disk(parent: Part, material: Surface, r: number, depth: number, x: number, y: number, z: number) {
  const part = mesh(parent, new THREE.CylinderGeometry(r, r, depth, 64), material, x, y, z);
  part.rotation.x = Math.PI / 2;
  return part;
}

// Revolve a closed cross section. The bevels catch the studio strip lights
// even when the view is almost parallel with the face of the ring.
function ring(parent: Part, material: Surface, inner: number, outer: number,
  z: number, length: number, bevel = .36) {
  const b = Math.min(bevel, (outer - inner) * .4, length * .4);
  const end = z + length;
  const profile = [
    [inner, z + b], [inner + b, z], [outer - b, z], [outer, z + b],
    [outer, end - b], [outer - b, end], [inner + b, end], [inner, end - b], [inner, z + b],
  ].map(([r, depth]) => new THREE.Vector2(r, depth));
  const lathe = new THREE.LatheGeometry(profile, 128);
  lathe.rotateX(Math.PI / 2);
  return mesh(parent, lathe, material);
}

// Bake rigid hardware of the same finish together once, including all
// the teeth on the dials. Only the moving groups need separate matrices.
function batch(part: Part) {
  const batches = new Map<Surface, THREE.BufferGeometry[]>();
  for (const child of [...part.children]) {
    if (!(child instanceof THREE.Mesh) || child.material.transparent) continue;
    child.updateMatrix();
    const shape = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry;
    shape.applyMatrix4(child.matrix);
    const list = batches.get(child.material) ?? [];
    list.push(shape);
    batches.set(child.material, list);
    part.remove(child);
  }
  for (const [material, shapes] of batches) {
    const combined = mergeGeometries(shapes);
    mesh(part, combined, material);
    for (const shape of shapes) shape.dispose();
  }
}

// A reproducible, seamless hide grain. The distance to the two nearest
// pores gives each cell a rounded crown and a narrow recessed seam.
function grain() {
  const size = 512;
  const cells = 56;
  let seed = 41;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const pores = Array.from({ length: cells * cells }, () => [random(), random()]);
  const data = new Uint8Array(size * size);
  for (let i = 0; i < data.length; i++) {
    const u = (i % size) * cells / size;
    const v = Math.floor(i / size) * cells / size;
    let nearest = 9, second = 9;
    for (let x = Math.floor(u) - 1; x <= Math.floor(u) + 1; x++) {
      for (let y = Math.floor(v) - 1; y <= Math.floor(v) + 1; y++) {
        const pore = pores[((y + cells) % cells) * cells + ((x + cells) % cells)];
        const d = (u - x - pore[0]) ** 2 + (v - y - pore[1]) ** 2;
        second = Math.min(second, Math.max(nearest, d));
        nearest = Math.min(nearest, d);
      }
    }
    data[i] = 205 * Math.min(1, Math.sqrt(second - nearest) * 1.6) + random() * 48;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.5, 1.5);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function engraving() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(512, 512);
  ctx.fillStyle = "#d0d8e2";
  ctx.font = "500 20px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [index, label] of ["ASPHERICAL   •   50 mm   1 : 1.4", "Ø 77    •    OPTICAL SYSTEM"].entries()) {
    ctx.save();
    ctx.rotate(index * Math.PI - (label.length - 1) * .019);
    for (const letter of label) {
      ctx.fillText(letter, 0, -480);
      ctx.rotate(.038);
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
}

export function buildCamera() {
  const root = new THREE.Group();
  const gunmetal = metal(0x353941, .29);
  const black = metal(0x15181e, .34, .64);
  const edge = metal(0x626976, .23);
  const chrome = metal(0xbcc1ca, .2, .95);
  const rubber = metal(0x15171b, .54, .12);
  const leather = metal(0x191b20, .43, .18);
  leather.bumpMap = grain();
  leather.bumpScale = 1.25;
  const blue = metal(0x135ada, .2, .63);
  const gold = metal(0xf1bd65, .27);
  const body = new THREE.Group();
  root.add(body);

  // Seamed magnesium chassis, grip, top plate, and sloped finder housing.
  block(body, black, 141, 83, 49, 8, -10, 0, -30);
  block(body, leather, 142, 64, 50, 7, -10, -3, -29);
  block(body, gunmetal, 142, 13, 51, 5, -10, 34, -29);
  block(body, black, 141, 7, 49, 3, -10, -38, -30);
  block(body, leather, 37, 74, 72, 13, -66, -3, -16);
  block(body, gunmetal, 39, 13, 65, 6, -66, 32, -14);
  block(body, black, 35, 6, 64, 3, -66, -38, -15);
  block(body, rubber, 49, 28, 20, 6, 0, 38, -54);
  const finder = new THREE.Shape();
  finder.moveTo(-32, 34);
  finder.lineTo(-19, 57);
  finder.lineTo(19, 57);
  finder.lineTo(32, 34);
  finder.closePath();
  mesh(body, new THREE.ExtrudeGeometry(finder, {
    depth: 43, bevelThickness: 2, bevelSize: 2, bevelSegments: 5,
  }), gunmetal, 0, 0, -49);
  block(body, black, 21, 2.6, 24, 1, 0, 60, -27);
  for (const side of [-1, 1]) {
    block(body, edge, 3, 1.4, 22, .5, 9 * side, 62, -27);
    const hook = mesh(body, new THREE.TorusGeometry(4, 1.3, 10, 32), chrome, -12 + side * 74, 22, -18);
    hook.rotation.y = .45 * side;
  }
  function dial(x: number, y: number, z: number, r: number, h: number, finish: Surface) {
    mesh(body, new THREE.CylinderGeometry(r, r, h, 64), finish, x, y, z);
    mesh(body, new THREE.CylinderGeometry(r - .8, r - .8, .55, 64), edge, x, y + h / 2, z);
    mesh(body, new THREE.CylinderGeometry(r - 1.2, r - 1.2, .7, 64), black, x, y + h / 2, z);
    for (let i = 0; i < 64; i++) {
      const a = tau * i / 64;
      mesh(body, new THREE.BoxGeometry(.47, h - .8, .48), gunmetal,
        x + r * Math.sin(a), y, z + r * Math.cos(a)).rotation.y = a;
      if (i % 4 === 0) {
        mesh(body, new THREE.BoxGeometry(.39, .2, 2), chrome,
          x + (r - 3) * Math.sin(a), y + h / 2 + .32, z + (r - 3) * Math.cos(a)).rotation.y = a;
      }
    }
  }
  dial(-52, 44, -33, 15, 9, black);
  dial(43, 43, -31, 13, 8, black);
  dial(-68, 40, 3, 9, 4, chrome);
  mesh(body, new THREE.CylinderGeometry(5.4, 6.2, 2, 48), gunmetal, -68, 44, 3);
  disk(body, chrome, 4, 3, 44, -17, -3);
  for (const x of [-45, 50]) {
    for (const y of [-32, 32]) {
      disk(body, edge, 1.7, 1.2, x, y, -3.6);
      block(body, black, 2.4, .36, .2, .05, x, y, -2.96).rotation.z = .62;
    }
  }
  block(body, black, 7, 16, 5, 2, -40, -10, -2);
  block(body, edge, 4, 11, 4, 1.8, -40, -10, 0);
  disk(body, blue, 2, 2, -36, 24, -3);
  disk(body, black, 34, 6, 0, 0, -3);
  ring(body, chrome, 27, 34, 0, 3);
  ring(body, black, 24, 27, 0, 2.5);
  block(body, gunmetal, 40, 28, 1, 1, 0, 0, 0);
  block(body, blue, 36, 24, 1, .4, 0, 0, .6);
  for (let i = 0; i < 8; i++) {
    const a = tau * i / 8;
    const x = 30 * Math.cos(a), y = 30 * Math.sin(a);
    disk(body, gunmetal, 1.6, .6, x, y, 3);
    mesh(body, new THREE.BoxGeometry(2, .35, .15), chrome, x, y, 3.3).rotation.z = a;
    disk(body, gold, .94, .8, 20 * Math.sin(a / 4 - .7), -20 * Math.cos(a / 4 - .7), 2);
  }
  batch(body);

  const components: { group: Part; travel: number }[] = [];
  function component(travel: number) {
    const group = new THREE.Group();
    components.push({ group, travel });
    root.add(group);
    return group;
  }

  const barrel = component(53);
  ring(barrel, gunmetal, 26, 34, 3, 7);
  ring(barrel, chrome, 32, 35, 5, 1);
  ring(barrel, black, 26, 39, 10, 46);
  ring(barrel, edge, 37, 39.5, 13, .8);
  ring(barrel, rubber, 38, 40, 20, 26);
  for (let i = 0; i < 160; i++) {
    const angle = i * tau / 160;
    mesh(barrel, new THREE.BoxGeometry(.85, .95, 24), rubber,
      40 * Math.cos(angle), 40 * Math.sin(angle), 33).rotation.z = angle;
  }
  for (const z of [16, 18, 48, 50, 52]) ring(barrel, gunmetal, 38, 39.4, z, .75);
  ring(barrel, blue, 37, 39.45, 53.5, 1.45);
  ring(barrel, black, 27, 39, 55, 3);
  for (let i = 0; i < 30; i++) {
    const angle = i * tau / 30;
    mesh(barrel, new THREE.BoxGeometry(.45, .45, i % 5 ? 1.6 : 3.2), chrome,
      39 * Math.cos(angle), 39 * Math.sin(angle), 11.8).rotation.z = angle;
  }
  batch(barrel);

  const iris = component(93);
  ring(iris, gunmetal, 24, 37, 58, 5);
  ring(iris, chrome, 34, 35, 63, .5);
  ring(iris, black, 23, 26, 63, .6);
  for (let i = 0; i < 9; i++) {
    const a = tau * i / 9;
    disk(iris, edge, 1.2, .6, 30 * Math.cos(a), 30 * Math.sin(a), 63);
  }
  batch(iris);
  const blades: THREE.Mesh[] = [];
  // Each overlapping leaf spans a ninth of the opening and curves
  // back beneath the fixed housing. Rotate the carrier as it opens.
  const segments = 28;
  const bladeSurface = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(new Float32Array(6 * (segments + 1)), 3);
  const indices = [];
  for (let i = 0; i < segments * 2; i += 2) {
    indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  }
  bladeSurface.setAttribute("position", vertices);
  bladeSurface.setIndex(indices);
  let previousOpening = -1;
  function setAperture(open: number) {
    if (open === previousOpening) return;
    previousOpening = open;
    const inside = .15 + 21.5 * open;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const r = inside + (26 - inside) * u;
      const start = .8 * u * (1 - .7 * open);
      for (let side = 0; side < 2; side++) {
        const a = start + side * (tau / 9 + .014);
        vertices.setXYZ(i * 2 + side, r * Math.cos(a), r * Math.sin(a), side * .64);
      }
    }
    vertices.needsUpdate = true;
    bladeSurface.computeVertexNormals();
    bladeSurface.computeBoundingSphere();
    blades.forEach((leaf, i) => { leaf.rotation.z = i * tau / 9 + open * .52; });
  }
  setAperture(0);
  for (let i = 0; i < 9; i++) {
    const leaf = mesh(iris, bladeSurface, metal(i % 2 ? 0x343945 : 0x292f38, .45, .55), 0, 0, 60);
    leaf.rotation.z = i * tau / 9;
    blades.push(leaf);
  }

  // This disc clears only the pixels visible through the physical aperture.
  // The resort and filmstrip are rendered immediately under the WebGL layer.
  const portal = disk(iris, new THREE.MeshBasicMaterial({
    color: 0, transparent: true, opacity: 0, blending: THREE.NoBlending,
  }), 24.5, .1, 0, 0, 59);
  portal.renderOrder = -10;
  portal.visible = false;

  const glasses: THREE.MeshPhysicalMaterial[] = [];
  const coatingStrength = { value: 1 };
  const optics = [
    [64, 28, 130], [70, 25, 166], [76, 30, 200], [83, 33, 245], [92, 36, 290],
  ];
  for (const [index, [z, radius, travel]] of optics.entries()) {
    const cell = component(travel);
    const front = index === optics.length - 1;
    const glass = new THREE.MeshPhysicalMaterial({
      color: front ? 0x3058b5 : 0x6f99ee, roughness: .065, metalness: 0,
      ior: 1.52, transmission: front ? .94 : .72, thickness: 2.2,
      clearcoat: .65, clearcoatRoughness: .05,
      iridescence: .48, iridescenceIOR: 1.38, transparent: true, depthWrite: false,
    });
    glasses.push(glass);
    const element = mesh(cell, new THREE.SphereGeometry(radius, 80, 32), glass, 0, 0, z);
    element.scale.z = front ? .132 : .094;
    if (front) {
      const coating = new THREE.ShaderMaterial({
        uniforms: { strength: coatingStrength },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 normalEye;
          varying vec3 toEye;
          varying vec2 face;
          void main() {
            vec4 view = modelViewMatrix * vec4(position, 1.);
            normalEye = normalMatrix * normal;
            toEye = -view.xyz;
            face = position.xy / 36.;
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: `
          uniform float strength;
          varying vec3 normalEye;
          varying vec3 toEye;
          varying vec2 face;
          void main() {
            vec3 ray = reflect(-normalize(toEye), normalize(normalEye));
            vec2 p = face - .25 * ray.xy;
            float r = length(p);
            float arc = pow(max(0., dot(normalize(p + .001), vec2(-.67, -.74))), 5.);
            float glint = exp(-85. * dot(p + vec2(.31, .42), p + vec2(.31, .42)));
            float flare = exp(-180. * dot(p - vec2(.32, .4), p - vec2(.32, .4)));
            vec3 blue = vec3(.03, .34, 1.);
            vec3 color = blue * (arc * (.27 + .38 * cos(31. * r)) + .11) * smoothstep(.23, .83, r);
            float rim = length(face + .08 * ray.xy);
            color += blue * (.13 + .1 * cos(108. * rim)) * smoothstep(.44, .86, rim);
            color += glint * vec3(.15, .76, 1.) + flare * vec3(.52, .78, 1.);
            color += blue * exp(-1200. * pow(abs(r - .61), 2.)) * .18;
            gl_FragColor = vec4(color, strength * (1. - smoothstep(.78, .93, length(face))));
          }`,
      });
      const reflection = mesh(cell, element.geometry, coating, 0, 0, z + .03);
      reflection.scale.copy(element.scale);
      reflection.renderOrder = 10;
    }
    element.renderOrder = index + 1;
    ring(cell, black, radius - 1.5, radius + 1, z - 2, 4);
    ring(cell, edge, radius, radius + 1.1, z + 1, .7);
    if (front) {
      ring(cell, gunmetal, 34, 41, z - 6, 13);
      ring(cell, black, 33.4, 40.8, z + 7, 1.4);
      ring(cell, edge, 39.8, 40.6, z + 8.4, .5);
      ring(cell, blue, 40, 41.25, z + 3.5, .65);
      for (let i = 0; i < 5; i++) ring(cell, black, 32.8, 34.5, z + 2 + i, .55);
      mesh(cell, new THREE.RingGeometry(34, 40, 128), engraving(), 0, 0, z + 8.6);
    } else {
      ring(cell, gunmetal, radius, 38, z - 2.5, 5);
    }
    batch(cell);
  }
  return { root, components, setAperture, glasses, coatingStrength, portal };
}
