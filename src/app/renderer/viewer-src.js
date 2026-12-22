// @ts-nocheck (browser code bundled with three.js, not Node: checked by running the app)
// 3D preview of a part: drag to turn, scroll to zoom. Exposes window.brooksViewer.show(container, positions).
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, MeshStandardMaterial,
  HemisphereLight, DirectionalLight, Box3, Vector3, Color, EdgesGeometry, LineSegments, LineBasicMaterial,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/** The dark lines on the edges. Not on a leather grain: there every pit is an edge, a million of them say nothing and cost seconds. */
const outline = (/** @type {HTMLElement} */ container, /** @type {BufferGeometry} */ geo) =>
  new LineSegments(geo.getAttribute("position").count > 300_000 ? new BufferGeometry() : new EdgesGeometry(geo, 30), new LineBasicMaterial({ color: cssColor(container, "--ink", "black"), transparent: true, opacity: 0.35 }));

let live = null; // one viewer at a time: the previous one is cleaned up

function cssColor(el, name, fallback) {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return new Color(v || fallback);
}

window.brooksViewer = {
  /** positions: Float32Array of triangle corners (x,y,z). Z is up, as in CAD. */
  show(container, positions) {
    this.dispose();
    const w = container.clientWidth || 400, h = container.clientHeight || 300;
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.setSize(w, h);
    container.append(renderer.domElement);
    const scene = new Scene();
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(positions, 3));
    geo.computeVertexNormals(); // not indexed: every triangle keeps its own flat normal
    const part = new Mesh(geo, new MeshStandardMaterial({ color: cssColor(container, "--stone", "gray"), roughness: 0.7, metalness: 0.05 }));
    scene.add(part);
    const edges = outline(container, geo);
    scene.add(edges);
    scene.add(new HemisphereLight("white", cssColor(container, "--stone", "gray"), 1.2));
    const sun = new DirectionalLight("white", 1.6); sun.position.set(1, -1.5, 2); scene.add(sun);
    const box = new Box3().setFromObject(part), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3());
    const sphere = size.length() / 2 || 1; // half the diagonal: every turn of the part fits
    const camera = new PerspectiveCamera(35, w / h, sphere / 100, sphere * 200);
    camera.up.set(0, 0, 1);
    const fit = () => { // far enough that the sphere fits both the height and the width of the surface
      const v = (camera.fov * Math.PI) / 360, hh = Math.atan(Math.tan(v) * camera.aspect);
      return (sphere * 1.15) / Math.sin(Math.min(v, hh));
    };
    const home = new Vector3(1.4, -1.8, 1.2).normalize();
    // Frame the part as it LOOKS, not by its box: an L-shaped bracket has its box centre in the empty corner, so the picture stood to one side.
    // Look from `dir`, measure where the real corners land on screen, move the target to the middle of that and move back until it fills ~85%.
    const step = Math.max(1, Math.floor(positions.length / 3 / 20000)), pt = new Vector3(), right = new Vector3(), up = new Vector3(), dirv = new Vector3();
    const frame = (dir, target) => {
      let dist = fit();
      for (let it = 0; it < 8; it++) {
        camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (let i = 0; i < positions.length; i += 3 * step) { pt.set(positions[i], positions[i + 1], positions[i + 2]).project(camera); if (pt.x < x0) x0 = pt.x; if (pt.x > x1) x1 = pt.x; if (pt.y < y0) y0 = pt.y; if (pt.y > y1) y1 = pt.y; }
        if (x0 > x1) break;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = Math.max((x1 - x0) / 2, (y1 - y0) / 2) / 0.85;
        const half = Math.tan((camera.fov * Math.PI) / 360) * dist;
        right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
        target.addScaledVector(right, cx * half * camera.aspect).addScaledVector(up, cy * half);
        dist *= Math.max(0.2, Math.min(5, k));
      }
      camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target);
    };
    const controls = new OrbitControls(camera, renderer.domElement);
    // The wheel scrolls the page, also with the pointer on the part; a pinch (the Mac sends it as Ctrl+wheel) or the full window zooms.
    renderer.domElement.addEventListener("wheel", (e) => { if (!e.ctrlKey && !container.classList.contains("is-big")) e.stopImmediatePropagation(); }, { capture: true });
    controls.enableDamping = true; const tgt0 = mid.clone(); frame(home, tgt0); controls.target.copy(tgt0); controls.update();
    let stopped = false;
    // The surface follows its box every frame (cheap): a ResizeObserver alone missed the jump to the full-window view on the real Mac, so the picture stayed left of centre.
    let lw = w, lh = h, refit = null;
    const resize = () => {
      const nw = container.clientWidth, nh = container.clientHeight;
      if (!nw || !nh || (nw === lw && nh === lh)) return;
      lw = nw; lh = nh; renderer.setPixelRatio(window.devicePixelRatio || 1); renderer.setSize(nw, nh); camera.aspect = nw / nh; camera.updateProjectionMatrix();
      refit?.(); // a new box size (full window and back) frames the part again; the first view, not where it was dragged to
    };
    const loop = () => { if (stopped) return; if (!container.isConnected) { window.brooksViewer.dispose(); return; } resize(); controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); };
    loop();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    // Fit = the first view again; zoom(k) moves the camera k times as far from the part (k < 1 = closer)
    const toFit = () => { const t = mid.clone(); frame(home, t); controls.target.copy(t); controls.update(); };
    const zoom = (k) => { const off = camera.position.clone().sub(controls.target).multiplyScalar(k); camera.position.copy(controls.target).add(off); controls.update(); };
    refit = toFit;
    live = { size: size.toArray(), fit: toFit, zoom, dispose() { stopped = true; ro.disconnect(); controls.dispose(); geo.dispose(); renderer.dispose(); renderer.domElement.remove(); } };
    return live.size;
  },
  /** A still picture (data URL) of a part from the same first view, for tiles. Own offscreen renderer, nothing stays running. */
  snapshot(container, positions, w = 320, h = 220) {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(w, h); renderer.setPixelRatio(2);
    const scene = new Scene(), geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(positions, 3)); geo.computeVertexNormals();
    const part = new Mesh(geo, new MeshStandardMaterial({ color: cssColor(container, "--stone", "gray"), roughness: 0.7, metalness: 0.05 }));
    scene.add(part, outline(container, geo), new HemisphereLight("white", cssColor(container, "--stone", "gray"), 1.2));
    const sun = new DirectionalLight("white", 1.6); sun.position.set(1, -1.5, 2); scene.add(sun);
    const box = new Box3().setFromObject(part), mid = box.getCenter(new Vector3()), sphere = box.getSize(new Vector3()).length() / 2 || 1;
    const camera = new PerspectiveCamera(35, w / h, sphere / 100, sphere * 200); camera.up.set(0, 0, 1);
    const v = (camera.fov * Math.PI) / 360, hh = Math.atan(Math.tan(v) * camera.aspect);
    camera.position.copy(mid).addScaledVector(new Vector3(1.4, -1.8, 1.2).normalize(), (sphere * 1.15) / Math.sin(Math.min(v, hh))); camera.lookAt(mid);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL("image/png");
    geo.dispose(); renderer.dispose();
    return url;
  },
  fit() { live?.fit(); },
  zoom(k) { live?.zoom(k); },
  dispose() { live?.dispose(); live = null; },
};
