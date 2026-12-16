import {
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  type WebGLRenderer,
} from "three";
import { palette } from "../vox";
import { variant } from "./reborn";

// Reuse the paused renderer. Redraw only when the player rotates the specimen.
export function examine(
  canvas: HTMLCanvasElement,
  renderer: WebGLRenderer,
  id: number,
) {
  const b = variant(id % 6, Math.floor(id / 6)),
    scene = new Scene();
  const model = new InstancedMesh(
    new BoxGeometry(0.98, 0.98, 0.98),
    new MeshStandardMaterial({ roughness: 0.56 }),
    b.cells.size,
  );
  let count = 0;
  for (const c of b.cells.values()) {
    model.setMatrixAt(count, new Matrix4().makeTranslation(c.x, c.y, c.z));
    model.setColorAt(count++, new Color(palette[c.m]));
  }
  model.computeBoundingSphere();
  const sphere = model.boundingSphere!,
    h =
      sphere.radius *
      1.08 *
      Math.max(1, renderer.domElement.height / renderer.domElement.width),
    w = (h * renderer.domElement.width) / renderer.domElement.height;
  const camera = new OrthographicCamera(-w, w, h, -h, 0.1, 150);
  const sun = new DirectionalLight(0xffe9ae, 3.1);
  sun.position.set(5, 10, -4);
  scene.add(model, sun, new HemisphereLight(0xfaffff, 0x9981ff, 2));
  scene.background = new Color(0x081039);
  canvas.width = renderer.domElement.width;
  canvas.height = renderer.domElement.height;
  const ctx = canvas.getContext("2d")!;
  let yaw = 2.38;
  const draw = () => {
    camera.position
      .set(47 * Math.sin(yaw), 17, 47 * Math.cos(yaw))
      .add(sphere.center);
    camera.lookAt(sphere.center);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0);
  };
  draw();
  let last = 0;
  canvas.onpointerdown = (e) => {
    last = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      yaw += (e.clientX - last) * 0.03;
      last = e.clientX;
      draw();
    }
  };
  canvas.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      yaw += e.key === "ArrowLeft" ? -0.25 : 0.25;
      draw();
    }
  };
  return () => {
    model.geometry.dispose();
    model.material.dispose();
    model.dispose();
  };
}
