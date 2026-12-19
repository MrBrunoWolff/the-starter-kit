# 2.5D with an orthographic camera

For a tactics game, tower defense map or overhead adventure, you can keep movement on two axes and let Three.js handle depth, lighting and occlusion. Objects keep their apparent size as they move away from the camera.

In `src/render.ts`, replace `PerspectiveCamera` with `OrthographicCamera` in the import. Replace the camera declaration, its position and the entire `resize` function with this block.

```ts
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
camera.position.set(0, 24, 18);
camera.lookAt(0, 0, 0);

export function resize(width: number, height: number) {
  renderer.setSize(width, height, false);
  const aspect = width / height;
  const halfHeight = 10 / Math.min(1, aspect);
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
}

resize(canvas.clientWidth || 1, canvas.clientHeight || 1);
```

Place the ground on XZ and use Y for height. Map the two shared position fields to X and Z. Add a grid or terrain mesh to the scene once. Add a light for materials that respond to lighting. Sprites can face the camera while buildings keep their geometry.

For pointer input, convert the pointer to normalized device coordinates using the canvas bounds. Cast a ray through the camera and intersect the ground plane. A direct screen-to-world scale ignores the tilt. Check targets near all four edges in both portrait and landscape.
