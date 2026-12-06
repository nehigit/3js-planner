# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev    # Start dev server (opens browser automatically, exposed on LAN)
npm run build  # Build to dist/
npm run lint   # ESLint, including the Rules of React (eslint-plugin-react-hooks recommended-latest)
npm run thumbnails        # Render the catalog previews into public/thumbnails/ (headless Chromium)
npm run check:thumbnails  # Fail if a catalog item lacks its previews or a preview is left over (runs in CI)
```

No test runner is configured. Run `npm run lint` after changing code. It must pass with no problems.

## Deployment

Every push to `main` triggers `.github/workflows/node.js.yml`, which runs `npm run lint` and `npm run check:thumbnails`, builds the app and deploys `dist/` to GitHub Pages. A lint error or a missing thumbnail fails the run, so nothing gets deployed. That's why `vite.config.js` sets `base: "/3js-planner/"`. Any asset paths must work under that sub-path.

## Coding preferences

- Prefer an existing @react-three/drei component or hook over custom code(controls, gizmos, cameras, loaders, shadows, Html labels, etc.). Check the threejs-impl-drei skill for available helpers before writing your own. Only write custom code when no Drei helper fits, and leave a short comment saying why.
- Prefer R3F-specific APIs and Drei components/utilities over native Three.js solutions. Before writing interaction or helper code, check whether Drei already provides it.
- Follow the Rules of React (enforced by `npm run lint`): no reading `ref.current` or mutating state/memoized values during render; use `useEffectEvent` when an effect must read the latest props without re-running on them; use `useState(() => ...)`, not `useMemo`, for objects that must stay stable.
- Mutating Three.js objects (matrices, materials) is fine in event handlers and effects, reached through refs. Fast-changing values like drag positions stay in Three objects, not React state.
- Props that only seed internal state use React's `default*` naming (`defaultPosition`). Controlled components take a value and an `onChange` that receives the next value.

## Architecture

This is a React Three Fiber (R3F) room planner app. `src/main.jsx` renders a `.layout` (see `index.css`) holding a `<main class="scene">` that the `<Canvas>` fills and DOM panels that float over it. `src/ui/Catalog.jsx` is the furniture catalog, a panel at the top left styled after the Leva GUI, with a tile per item showing its thumbnail (see Thumbnails below) (its theme tokens are CSS variables in `Catalog.css`, shared by every DOM panel; keep new DOM UI in that style). Clicking a tile opens `ItemDialog.jsx`, and dragging it adds the item to the room (see Placement below). Drei's `<Html>` is only for labels anchored in the scene. `App.jsx` composes the scene and owns the `room` state: `{ min: [x,y,z], max: [x,y,z] }`, the room's **interior**, and the placed furniture, `items`: `[{ uid, id, position }]` (`id` is the catalog entry; `position` only seeds the uncontrolled `Draggable`). Lighting lives in `src/scene/Lights.jsx`.

**Furniture** (`src/furniture/`): `catalog.js` is a static list of `{ id, category, size: [w,h,d] in metres }`, one entry per KayKit Furniture Bits model. The `id` is the model's file name in `public/models/furniture/`, which `FurnitureModel.jsx` loads with `useGLTF` (the URL and `preloadModel` are in `modelUrl.js`), scales by `KAYKIT_SCALE` (2/3, since KayKit models are about 1.5 units to a metre) and centres on X/Z. `size` is the model's bounds at that scale. It holds no text: names come from the translations as `furniture.<id>` and `category.<category>`. Placed furniture references entries by `id` only. It isn't persisted yet; it will be in `localStorage`. There is no backend and none is planned.

**Item popup** (`src/ui/ItemDialog.jsx`): a modal native `<dialog>` (`showModal()`, so the browser handles the backdrop, focus and Escape). It also closes with its × button and a click on the backdrop, but only if the press started on the backdrop, so a rotate-drag released outside doesn't close it. It shows the item in a second `<Canvas>`, which is created once and kept, paused (`frameloop="never"`), while the popup is closed. A fresh WebGL context per popup took a visible moment on its first frame (compiling shaders, processing the environment lighting).
- `WarmUp` does that work ahead of the first open, `WARM_UP_DELAY` after the app starts, with a model in the scene and `gl.compileAsync`.
- So that R3F keeps the canvas (it only sets up one that has a size), the closed `<dialog>` is hidden with `visibility: hidden` and stays laid out (see `ItemDialog.css`), instead of the browser's `display: none`.
- Per open, `ItemScene` (keyed by item) mounts the model and `<OrbitControls enablePan={false}>` with zoom limits scaled to the item's size. The camera is fitted to the model before its first frame with `fitCamera` from `src/furniture/framing.js`, the same framing the thumbnails use. This replaces Drei's `<Bounds>`, which always animates the camera in and fits a box, not the thumbnails' sphere.
- The canvas stays hidden until it has drawn the current item, so a frame left from the previous one never shows. The low-resolution thumbnail only fades in if the model takes over 400 ms (its first download). The popup is view-only by design: furniture is only added by dragging a tile.

**Placement** (`src/placement/`): dragging a catalog tile into the room. The catalog is DOM outside the Canvas, so the two share `PlacementContext` (the state) and `PlacementActionsContext` (`startDrag`, `endDrag`, `setDropZone`, created once). Tiles only use the actions, so a drag starting doesn't re-render all of them, which would delay the ghost. `PlacementProvider` wraps both in `main.jsx`, and the Canvas forwards the context.
- Only rarely changing values are state: `drag` (`{ item, pointerId, clientX, clientY }`) and `dropZone` (`'room'`, `'outside'` (the rest of the scene) or null). Pointer positions stay out of React state: `DragGhost` moves through its ref and `DropPreview` through its group.
- `CatalogTile` (in `Catalog.jsx`) handles the gesture:
  - A press captures the pointer and preloads the model.
  - Moving `DRAG_THRESHOLD` px calls `startDrag`. Otherwise it's a click, which opens the popup, as do Enter and Space. The click a drag ends with is ignored.
  - The tile ends the drag in `onLostPointerCapture`, which follows the pointer-up or cancel. Ending it there rather than in window listeners set up by an effect means a quick release or a touch `pointercancel` right after the drag started isn't missed. Escape cancels it (provider).
  - Tiles have `touch-action: pan-y`, and a mostly vertical touch move is left to the browser to scroll.
  - Because the pointer is captured, R3F gets no events during the drag. That keeps the scene's hover cursors and OrbitControls quiet, and `html.is-placing` shows a grabbing cursor.
- `DragGhost` (in `src/ui/`) is the thumbnail following the pointer. It's opaque from its first frame and starts at the latest pointer position, which it always tracks. It hides in the room. Over the rest of the scene it stays as is and the cursor is not-allowed (`html.is-placing-outside`).
- `DropPreview` (in `App`, inside the Canvas) projects the window's pointer events onto the floor by hand.
  - It counts as over the floor only if `document.elementFromPoint` is the canvas, so panels block it.
  - **Furniture is only dropped inside the room.** `roomFloorPoint` intersects the floor plane and accepts points in the room, or within `margin` (`WALL_THICKNESS`) of it, at the foot of a wall. A ray that leaves the room's interior box through a wall points at the inside of that wall, so the item goes against that wall, inside the room, not on the floor behind it. Anything else is `'outside'` and a release there adds nothing.
  - The point is kept fully inside with `keepInside` and the item's catalog `size`, so the preview is where the drop lands. (Moving a placed item afterwards still follows `Draggable`'s soft bounds, which allow outside.)
  - It shows the model, faded with `setGroupOpacity` (safe, since `FurnitureModel` clones materials), gliding to that spot, plus a footprint whose outline draws through walls.
  - Its window `pointerup` listener calls `onPlace(id, position)`. `App` adds the item and selects it, so its rotation ring shows. Each placed item has its own `<Suspense>`.

**Thumbnails**: catalog tiles show pre-rendered images, not live 3D (one WebGL context per tile would hit the browser's limit; Drei `<View>` would draw under the opaque catalog panel). `src/furniture/thumbnails.js` holds the frame count/size and file names. Per item, `public/thumbnails/` has `<id>.webp` (the still) and `<id>_turntable.webp` (`TURNTABLE_FRAMES` frames side by side, turning around Y; frame 0 is the still). `ItemPreview` in `Catalog.jsx` shows the still and, on hover, loads the strip and steps through it with a CSS `steps()` animation. The images are generated locally and committed, not built in CI: after adding or changing a model, run `npm run thumbnails` and commit `public/thumbnails/`. `scripts/thumbnails.js` starts the Vite dev server and opens `scripts/thumbnails/` (a dev-only page, not in the build) in headless Chromium via `puppeteer-core` (`/usr/bin/chromium`, or set `CHROME_PATH`). The page renders each item with the app's `FurnitureModel` and `Lights` (`background={false} showHelper={false}`), with a camera fitted to its bounding sphere (`framing.js`, shared with the item popup). The script writes the files only after closing the server, because `vite-plugin-restart` restarts it on changes to `public/`.

**Translations** (`src/i18n/`): the UI is in English and Polish via i18next (`react-i18next`). `en.json` is the reference with every key; `pl.json` mirrors it (a missing key falls back to English and warns in dev). Never hard-code user-facing text: use `const { t } = useTranslation()` and add the key to both files. Composed sentences are one key with `{{placeholders}}`, not concatenated pieces, because word order differs between the languages. Dimensions always use a dot as the decimal separator in both languages (`formatMetres` in `src/ui/formatMetres.js`). The language is detected from `localStorage` (`language`) then the browser, and switched with the PL/EN button in the catalog title bar; `index.js` also keeps `<html lang>` in sync.

**Camera controls are never passed as props.** `<OrbitControls makeDefault />` registers itself in R3F state, and Drei's `DragControls` pauses it automatically during drags. Its `target` is the initial room's center (`ORBIT_TARGET` in `App.jsx`) and doesn't follow resizes.

**Interaction** (`src/interaction/`): dragging is done with Drei's `DragControls`, not hand-written pointer handlers. Things to know about it:
- It positions its group through a `matrix` (`matrixAutoUpdate` is off), so a `position` prop on it is ignored. Pass the starting `Matrix4` once, then read or move the object through the group's `matrix` (via its forwarded `ref`).
- `axisLock` is the drag plane's *normal*: `axisLock="y"` drags on the XZ plane.
- `autoTransform={false}` makes it controlled: it only reports the intended matrix in `onDrag` (used by `CornerHandle`).
- `dragConfig={{ enabled }}` turns dragging on or off.
- It doesn't call `stopPropagation()`, so overlapping draggables behind each other would both start a drag (and, since its drag offset lives in module-level variables shared by all instances, the one behind jumps onto the other). `Draggable` wraps it in a group that stops the pointer-down once it has passed `DragControls`. That group captures the pointer first, because R3F only lets an object capturing the pointer stop propagation, and `DragControls` has captured it by then. It releases it again right away: R3F otherwise keeps it until a frame after the release, so `Selectable` couldn't stop the click and the room behind would deselect the item.

Pieces:
- `Draggable.jsx` is uncontrolled (`defaultPosition`, `onDrag(position)`). It maps `plane` to `axisLock` and `hardBounds` to `dragLimits`, and delegates soft bounds to `useSoftBounds`.
- `useSoftBounds.js` fades the object (`setGroupOpacity`) unless it's fully inside `bounds` (`isInside`), i.e. while it straddles an edge (the position a drop would correct) and while it's outside. On drop it snaps the object fully inside/outside any edge it straddles. When `bounds` change (via `useEffectEvent`), an object whose center *was* inside is pushed so it stays inside (`keepInside`), and an object that was outside isn't moved. "Was" is the last check before the change, so a fast resize can't flip an object outside. Every move is reported through `onSnap`.
- `bounds.js` holds the pure bound math. `snapToBounds` only snaps an axis if the object overlaps the bounds on the other axes, so objects beside the room aren't moved along it. `setGroupOpacity.js` multiplies each material's own opacity (remembered in `material.userData.original`) and mutates materials in place, so shared materials fade everywhere.
- `useHoverCursor.js` is hover state plus Drei's `useCursor`, shared by all draggables.
- `Selectable.jsx` is press feedback plus a rotation gizmo, nested *inside* a `Draggable` (translation outside, rotation inside): `<Draggable><Selectable>…</Selectable></Draggable>`. Controlled: `selected`, `onSelect(next)`, optional `onRotate(angleY)`. While pressed the item damps its `scale` to 0.9 in `useFrame` (a ref holds the target, not state) and grows back on release; release is caught on `window` because `DragControls` captures the pointer. A click is an R3F `onClick` with `event.delta <= 2`, so a drag doesn't toggle. When selected, Drei's `TransformControls` (`mode="rotate"`, only Y shown) is portaled to the scene root and attached to the item's group, so rotation is the group's `rotation.y`. `TransformControls` listens on the canvas outside R3F's events, so `Selectable` stops the pointer-down on the item while the ring is hovered (`controls.axis`), otherwise the press would also start a drag. A tap (no movement) on the ring where it overlaps the room or sky still counts as a click there and deselects. With Shift held the angle snaps to multiples of 45° (absolute, done in `onObjectChange`; the controls' own `rotationSnap` would snap relative to the drag start). Keyboard state comes from Drei's `KeyboardControls` mounted in `main.jsx` with the map in `keyboard.js`; read it with `useKeyboardControls`.
- Selection is owned by `App.jsx` as `selectedId`, an item's `uid` (one gizmo at a time). Clicks on the floor or walls deselect through `Room`'s `onClick` (a click, not a drag; `Room` still stops propagation), and clicks on nothing through `onPointerMissed` on the group wrapping the scene.
- `boundsContext.js` lets things nested in a `Draggable` re-run its checks: `Selectable` calls `updateFade()` while the ring rotates the item (its footprint changes) and `settle()` when the ring is released, so a rotation that pushes the item into a wall fades it and snaps it on release like a drop.
- `useSoftBounds` measures the object's half size on pointer down (`beginDrag`, from an inner group in `Draggable`, not from `onDragStart`, which `DragControls` only fires after the pointer moved) and snaps the drop with that size, so the press shrink doesn't let objects overlap a wall.

**Room system** (`src/room/`):
- `Room.jsx` builds the floor and walls *outside* `min`/`max`, so the interior is exactly the usable space and `room` can be passed straight to `Draggable` as `bounds`. Its `<group>` stops propagation of pointer events, so walls block objects behind them (orbiting from a wall still works). Objects snapped *outside* clear the walls too: `App` passes `WALL_THICKNESS` to `Draggable` as `boundsMargin`, which `bounds.js` adds around `bounds` for the outside edges. Every part gets world-space UVs (`worldUVs.js`, in metres), so the wall texture (`src/assets/textures/wall/`, tiled once per `WALL_TEXTURE_SIZE`) keeps its scale and stays put while the room is resized. Across a part's thickness the UVs are pinned to the part instead, so wall tops don't slide over the texture.
- `ResizableRoom.jsx` is controlled (`room`, `onChange(nextRoom)`). The `CORNERS` table says which bound (`min`/`max`) each corner moves on X and Z. `moveCorner` applies a drag with `MIN_SIZE = 0.5`.
- `CornerHandle.jsx` is a handle (visible only on hover): a controlled `DragControls` on the XZ plane.

## Project state

This is an early-stage project. The `README.md` backlog (written in Polish, as are some code comments) lists planned features: a 2D/3D view toggle (GSAP transition to an orthographic top-down camera), showing wall lengths while resizing in 2D, adding/moving furniture (furniture can pass through other furniture while dragging but can't be dropped on it), a furniture attribute popup UI, first-person mode, and day/night.
