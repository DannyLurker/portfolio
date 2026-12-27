import { getImageProps } from "next/image";
import * as THREE from "three";
import { buildCamera } from "./camera-model";

type Context = CanvasRenderingContext2D;
type Picture = HTMLImageElement;

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

async function load(src: string, width: number) {
  const picture = new Image();
  const { props } = getImageProps({ src, alt: "", width, height: width });
  picture.src = props.src;
  await picture.decode();
  return picture;
}

function drawStrip(ctx: Context, screens: Picture[], time: number) {
  const { width, height } = ctx.canvas;
  const reveal = ease(.66, .801, time);
  const pull = ease(.79, .938, time);
  const gate = Math.min(width, height * 16 / 9);
  const frameWidth = mix(Math.max(width, height * 16 / 9) * (1.85 - .85 * reveal), gate * .2836, pull);
  const frameHeight = frameWidth * 9 / 16;
  const pitch = frameWidth * 1.071;
  const border = frameHeight * .138;

  ctx.save();
  ctx.translate(width * .5 - frameWidth * .20 * (1 - reveal), height * .48);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-width, -height, width * 2, height * 2);
  ctx.fillStyle = "#101114";
  ctx.fillRect(-width, -frameHeight / 2 - border, width * 2, frameHeight + border * 2);
  ctx.fillStyle = "#fff";
  const step = pitch / 12;
  for (let i = -18; i <= 18; i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect((i - .215) * step, side * (frameHeight + border) / 2 - step * .155,
        step * .43, step * .31, step * .075);
      ctx.fill();
    }
  }

  screens.forEach((picture, index) => {
    const center = (index - 1) * pitch;
    if (Math.abs(center) > (width + frameWidth) / 2) return;
    const w = picture.naturalWidth;
    const h = picture.naturalHeight;
    const cropWidth = Math.min(w * .988, h * 16 / 9);
    const cropHeight = cropWidth * 9 / 16;
    ctx.drawImage(picture, 0, (h - cropHeight) / 2, cropWidth, cropHeight,
      center - frameWidth / 2, -frameHeight / 2, frameWidth, frameHeight);
  });
  ctx.restore();
}


// The surrounding softboxes are visible only to the reflective materials.
function studio(renderer: THREE.WebGLRenderer) {
  const booth = new THREE.Scene();
  booth.background = new THREE.Color(.11, .12, .145);
  const panel = new THREE.PlaneGeometry();
  function box(x: number, y: number, z: number, width: number, height: number,
    power: number, tint = 0xffffff) {
    const finish = new THREE.MeshBasicMaterial({ color: tint });
    finish.color.multiplyScalar(power);
    const light = new THREE.Mesh(panel, finish);
    light.position.set(x, y, z);
    light.scale.set(width, height, 1);
    light.lookAt(0, 0, 0);
    booth.add(light);
  }
  box(-4, 6, 2, 7, 3, 5);
  box(3, 4, -4, 7, 1, 8);
  box(-6, 1, -4, .8, 6, 5, 0x6da6ff);
  box(6, 0, 3, 1, 7, 5);
  box(2, 2, 6, 2.4, 1.3, 3, 0xc9e2ff);
  box(-2, -4, 4, 5, .4, 2, 0x477dff);
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(booth, 0, .1, 30);
  generator.dispose();
  panel.dispose();
  for (const child of booth.children) {
    if (child instanceof THREE.Mesh) child.material.dispose();
  }
  return environment;
}

function contactShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,.38)");
  gradient.addColorStop(.55, "rgba(0,0,0,.15)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(218, 212),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-10, -42, 6);
  return shadow;
}

export async function createScene(canvas: HTMLCanvasElement, gallery: HTMLCanvasElement) {
  const context = gallery.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  const strip = context;
  const screens = await Promise.all([
    load("/projects/bhinneka.png", 384),
    load("/projects/breeze-resort.png", 960),
    load("/projects/dokter-property.png", 384),
  ]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.transmissionResolutionScale = .5;
  const environment = studio(renderer);
  const scene = new THREE.Scene();
  scene.environment = environment.texture;
  const model = buildCamera();
  const shadow = contactShadow();
  const key = new THREE.DirectionalLight(0xfff9f4, 1.6);
  key.position.set(-4, 6, 3);
  const rim = new THREE.DirectionalLight(0x699cff, 2);
  rim.position.set(3, 2, -5);
  scene.add(model.root, key, rim, shadow);
  const eye = new THREE.PerspectiveCamera(28, 1, .15, 4500);
  const target = new THREE.Vector3();
  const background = new THREE.Color();
  let mobile = false;

  function resize() {
    const width = canvas.clientWidth;
    const height = Math.max(1, canvas.clientHeight);
    const density = Math.min(devicePixelRatio, 2, 1750 / Math.max(width, height));
    renderer.setSize(Math.round(width * density), Math.round(height * density), false);
    gallery.width = canvas.width;
    gallery.height = canvas.height;
    mobile = width < 768 && height > width;
    eye.aspect = width / height;
  }

  function draw(time: number) {
    // The physical aperture masks the screen until the last blade is
    // outside the frustum. Continue with just the filmstrip after that.
    if (time >= .60) drawStrip(strip, screens, time);
    canvas.style.visibility = time >= .79 ? "hidden" : "visible";
    if (time >= .79) return;

    const push = ease(0, .19, time);
    const pull = ease(.14, .34, time);
    const track = ease(.305, .455, time);
    const orbit = ease(.392, .586, time);
    const align = ease(.525, .646, time);
    const travel = ease(.56, .78, time);
    const open = ease(.60, .737, time);
    const dark = ease(.11, .235, time);
    background.setRGB(1 - dark, 1 - dark, 1 - dark);
    renderer.setClearColor(background, 1);
    shadow.material.opacity = 1 - ease(.075, .20, time);
    shadow.visible = shadow.material.opacity > 0;

    for (const [index, { group, travel: distance }] of model.components.entries()) {
      const stagger = index * .004;
      const expand = ease(.134 + stagger, .334 + stagger, time);
      const dock = ease(.42 + stagger, .58 + stagger, time);
      group.position.z = distance * expand * (1 - dock);
      group.rotation.z = (expand - dock) * .16 * (index % 2 ? -1 : 1);
    }
    model.setAperture(open);
    model.portal.visible = open > 0;
    model.glasses.forEach((material, i) => {
      material.opacity = 1 - ease(.57 + (4 - i) * .008, .635 + (4 - i) * .008, time);
    });
    model.coatingStrength.value = model.glasses[4].opacity;

    // Aim down the optical axis as the cells come home. Framing uses
    // a film offset, so the opening composition doesn't skew the orbit.
    const yaw = THREE.MathUtils.degToRad(mix(-32, -69, push) * (1 - orbit));
    const pitch = THREE.MathUtils.degToRad((14 - 9 * push) * (1 - orbit));
    const center = ease(.056, .176, time);
    const front = 92 + model.components[model.components.length - 1].group.position.z;
    const aimZ = mix(mix(18 + 149 * pull, front, ease(.342, .535, time)), 59, align);
    target.set(-9 * (1 - center), 4 * (1 - center), aimZ);
    const start = Math.max(382, (mobile ? 431 : 807) / eye.aspect);
    const side = Math.max(305, 480 / eye.aspect);
    const spread = Math.max(382, 1140 / eye.aspect);
    const rail = mix(start, side, push) + (spread - side) * pull;
    const close = Math.max(268, 250 / eye.aspect);
    const follow = rail * (1 - .23 * track);
    const approach = mix(follow, close, orbit);
    const macro = mix(approach, 158, align);
    const distance = mix(macro, 7, travel);
    eye.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw).add(target);
    eye.lookAt(target);
    eye.updateProjectionMatrix();
    eye.projectionMatrix.elements[8] = (mobile ? -.045 : -.414) * (1 - center);
    eye.projectionMatrix.elements[9] = -(mobile ? .48 : .04) * (1 - center);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    renderer.render(scene, eye);
  }

  function dispose() {
    const surfaces = new Set<THREE.Material>();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      surfaces.add(object.material);
    });
    for (const material of surfaces) {
      if ("map" in material && material.map instanceof THREE.Texture) material.map.dispose();
      if ("bumpMap" in material && material.bumpMap instanceof THREE.Texture) material.bumpMap.dispose();
      material.dispose();
    }
    environment.dispose();
    renderer.dispose();
  }
  return { resize, draw, dispose };
}
