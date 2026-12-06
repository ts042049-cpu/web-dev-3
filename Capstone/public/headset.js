import * as THREE from "./assets/three.module.min.js";

const PI = Math.PI;

function strip(innerX, innerY, outerX, outerY, start, end, depth, bevel) {
  const shape = new THREE.Shape();
  for (let step = 0; step <= 64; step++) {
    const theta = start + (end - start) * step / 64;
    const x = outerX * Math.cos(theta);
    const y = outerY * Math.sin(theta);
    if (step === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let step = 64; step >= 0; step--) {
    const theta = start + (end - start) * step / 64;
    shape.lineTo(innerX * Math.cos(theta), innerY * Math.sin(theta));
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel,
    bevelSize: bevel, bevelSegments: 4, steps: 1,
  });
  geometry.translate(0, .15, -depth / 2 + bevel);
  geometry.computeVertexNormals();
  return geometry;
}

function lathe(profile) {
  return new THREE.LatheGeometry(profile.map(([radius, axis]) => new THREE.Vector2(radius, axis)), 80);
}

function texture(mode) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = mode === "metal" ? "#767788" : "#5c5d68";
  context.fillRect(0, 0, 256, 256);
  let seed = 63;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (mode === "metal") {
    for (let radius = 1; radius < 180; radius += .65) {
      context.beginPath();
      context.arc(128, 128, radius, 0, PI * 2);
      context.strokeStyle = random() > .42 ? "#b8baca55" : "#05071142";
      context.lineWidth = .45;
      context.stroke();
    }
  } else {
    for (let count = 0; count < 16000; count++) {
      context.fillStyle = random() > .5 ? "#dde3ff3e" : "#01030d72";
      context.fillRect(random() * 256, random() * 256, random() * 1.8 + .6, random() * 1.8 + .6);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}

function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function buildHeadset() {
  const model = new THREE.Group();
  const metalGrain = texture("metal");
  const leatherGrain = texture("leather");
  const metal = new THREE.MeshStandardMaterial({ color: "#525c7a", metalness: .8, roughness: .31 });
  const graphite = new THREE.MeshPhysicalMaterial({
    color: "#303647", metalness: .77, roughness: .31, clearcoat: .5, clearcoatRoughness: .21,
  });
  const raised = new THREE.MeshPhysicalMaterial({
    color: "#4b536e", metalness: .75, roughness: .35, roughnessMap: metalGrain, clearcoat: .25,
  });
  const leather = new THREE.MeshStandardMaterial({
    color: "#252737", roughness: .87, metalness: .025, bumpMap: leatherGrain, bumpScale: .018,
  });
  const dark = new THREE.MeshStandardMaterial({ color: "#10111b", roughness: .8, bumpMap: leatherGrain, bumpScale: .012 });
  const light = new THREE.MeshStandardMaterial({
    color: "#536bff", emissive: "#3c61ed", emissiveIntensity: 1.15, metalness: .3, roughness: .34,
  });
  const mark = new THREE.MeshStandardMaterial({ color: "#a5b5ed", metalness: .25, roughness: .42 });
  addMesh(model, strip(1.03, 1.26, 1.15, 1.38, .12, PI - .12, .32, .033), graphite);
  addMesh(model, strip(.91, 1.14, 1.07, 1.30, .37, PI - .37, .28, .045), leather);
  for (const side of [-1, 1]) {
    const path = Array.from({ length: 54 }, (_, index) => {
      const theta = .18 + (PI - .36) * index / 53;
      return new THREE.Vector3(1.127 * Math.cos(theta), 1.347 * Math.sin(theta) + .15, side * .15);
    });
    addMesh(model, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 58, .014, 6, false), metal);
  }

  for (const sign of [-1, 1]) {
    const guide = addMesh(model, new THREE.BoxGeometry(.16, .34, .24), graphite, sign * 1.085, .175, 0);
    guide.rotation.z = sign * .15;
    const pivot = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sign * 1.07, .24, 0),
      new THREE.Vector3(sign * 1.12, -.04, 0),
      new THREE.Vector3(sign * 1.23, -.24, 0),
      new THREE.Vector3(sign * 1.35, -.46, 0),
    ]);
    addMesh(model, new THREE.TubeGeometry(pivot, 23, .083, 14), metal);
    const cup = new THREE.Group();
    cup.position.set(sign * 1.10, -.62, 0);
    cup.rotation.z = -sign * (PI / 2 - .105);
    cup.rotation.y = sign * .065;
    model.add(cup);
    const shape = new THREE.Group();
    shape.scale.set(1.13, 1, .90);
    cup.add(shape);
    addMesh(shape, lathe([[.01,-.13],[.46,-.13],[.5,-.10],[.53,-.04],[.54,.045],[.52,.13],[.49,.17],[.01,.17]]), graphite);
    addMesh(shape, lathe([[.01,.168],[.45,.168],[.493,.173],[.488,.183],[.457,.2],[.01,.2]]), raised);
    const face = addMesh(shape, new THREE.CircleGeometry(.455, 80), raised, 0, .201, 0);
    face.rotation.x = -PI / 2;
    const seam = addMesh(shape, new THREE.TorusGeometry(.484, .009, 8, 80), light, 0, .175, 0);
    seam.rotation.x = PI / 2;
    const cushion = addMesh(shape, new THREE.TorusGeometry(.419, .129, 26, 80), leather, 0, -.21, 0);
    cushion.rotation.x = PI / 2;
    cushion.scale.z = 1.16;
    const lining = addMesh(shape, new THREE.CircleGeometry(.342, 64), dark, 0, -.18, 0);
    lining.rotation.x = PI / 2;
    const detail = [-.077, -.029, .018, .064].map((x, index) => {
      const depths = [.022, .065, -.028, .013];
      return new THREE.Vector3(x, .206, depths[index]);
    });
    addMesh(shape, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(detail, false, "catmullrom", .05), 20, .0075, 6), mark);
    for (let index = 0; index < 3; index++) {
      addMesh(shape, new THREE.SphereGeometry(.016, 10, 8), index === 0 ? light : dark, -.465, .06, .06 + index * .085);
    }
  }
  return model;
}

function addLighting(scene, renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#11192f");
  const softbox = (color, position, scale) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(...scale), new THREE.MeshBasicMaterial({ color }));
    box.position.set(...position);
    room.add(box);
  };
  softbox("#bfcfff", [2.7, 3.1, 2.1], [3, .45, 1.6]);
  softbox("#5964fe", [-3, .7, -2.5], [1.1, 4, 1.5]);
  softbox("#dfebff", [-2.1, 1, 2.9], [.9, 3.1, 1]);
  softbox("#9a73ff", [3.2, -.8, -1.5], [1, 2.8, 1.7]);
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(room, .045).texture;
  scene.environmentIntensity = 1.27;
  generator.dispose();
  for (const box of room.children) { box.geometry.dispose(); box.material.dispose(); }
  scene.add(new THREE.HemisphereLight("#c0c7ff", "#292d62", 1.28));
  for (const [color, intensity, position] of [
    ["#dce6ff", 3.0, [2.7, 4.5, 5]],
    ["#7182fe", 4.2, [-3, 2, -2]],
    ["#9d6fff", 3.6, [4, -1, -3]],
    ["#67bbff", 1.8, [0, -3, 4]],
  ]) {
    const lamp = new THREE.DirectionalLight(color, intensity);
    lamp.position.set(...position);
    scene.add(lamp);
  }
}

export function mountHeadset() {
  const stage = document.querySelector("#model-art");
  const action = document.querySelector("#spin-model");
  const orbit = document.querySelector(".orbit-system");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    action.hidden = true;
    document.querySelector(".model-hint").hidden = true;
    stage.removeAttribute("tabindex");
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 60);
  camera.position.z = 6.05;
  addLighting(scene, renderer);
  const model = buildHeadset();
  scene.add(model);
  let visible = true;
  let dragging = false;
  let interacted = false;
  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let twist = 0;
  let scrollProgress = 0;
  let frame = 0;
  let last = 0;
  model.rotation.set(.06, -.67, -.17);
  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }
  function activate() { stage.classList.add("is-ready"); }
  function draw(time) {
    frame = 0;
    if (!visible) return;
    const duration = Math.min((time - last) / 1000, .05);
    const fade = reducedMotion.matches ? 1 : 1 - Math.exp(-duration * 13);
    last = time;
    const progress = reducedMotion.matches ? 0 : scrollProgress;
    model.rotation.x += (.06 + tiltX + progress * .26 - model.rotation.x) * fade;
    model.rotation.y += (-.67 + twist + tiltY + progress * 4.25 - model.rotation.y) * fade;
    model.rotation.z += (-.17 - progress * .33 - model.rotation.z) * fade;
    model.position.y = .04 - progress * .13 + (reducedMotion.matches ? 0 : Math.sin(time * .0014) * .045);
    model.scale.setScalar(1.03 - progress * .17);
    orbit.style.transform = "translate(-50%, -50%) rotate(" + (progress * -22) + "deg) scale(" + (1 + progress * .13) + ")";
    renderer.render(scene, camera);
    if (!reducedMotion.matches || dragging) frame = requestAnimationFrame(draw);
  }
  function requestDraw() { if (visible && !frame) frame = requestAnimationFrame(draw); }
  function onScroll() {
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / (stage.clientHeight * .74)));
    if (!reducedMotion.matches) {
      if (scrollProgress > .045 || interacted) activate();
      else stage.classList.remove("is-ready");
    }
    requestDraw();
  }
  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    dragging = true;
    interacted = true;
    pointerX = event.clientX;
    pointerY = event.clientY;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
    activate();
    requestDraw();
  });
  stage.addEventListener("pointermove", (event) => {
    if (dragging) {
      twist += (event.clientX - pointerX) * .012;
      tiltX = THREE.MathUtils.clamp(tiltX + (event.clientY - pointerY) * .006, -.75, .75);
      pointerX = event.clientX;
      pointerY = event.clientY;
    } else if (!reducedMotion.matches && event.pointerType === "mouse") {
      const bounds = stage.getBoundingClientRect();
      tiltY = (event.clientX - bounds.left - bounds.width / 2) / bounds.width * .28;
    }
    requestDraw();
  });
  function stopDrag() {
    dragging = false;
    stage.classList.remove("is-dragging");
    requestDraw();
  }
  stage.addEventListener("pointerup", stopDrag);
  stage.addEventListener("pointercancel", stopDrag);
  stage.addEventListener("pointerleave", () => { tiltY = 0; });
  stage.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    interacted = true;
    twist += event.key === "ArrowLeft" ? -.28 : .28;
    activate();
    requestDraw();
  });
  action.addEventListener("click", () => {
    interacted = true;
    twist += reducedMotion.matches ? PI / 2 : PI * 2;
    activate();
    requestDraw();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestDraw();
  }).observe(stage);
  window.addEventListener("scroll", onScroll, { passive: true });
  reducedMotion.addEventListener("change", onScroll);
  renderer.domElement.addEventListener("webglcontextlost", () => stage.classList.remove("is-ready"));
  onScroll();
}
