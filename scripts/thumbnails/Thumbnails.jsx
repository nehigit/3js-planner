import { Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CATALOG } from '../../src/furniture/catalog'
import { THUMBNAIL_SIZE, TURNTABLE_FRAMES, thumbnailFile, turntableFile } from '../../src/furniture/thumbnails'
import FurnitureModel from '../../src/furniture/FurnitureModel'
import Lights from '../../src/scene/Lights'

/*
    Renders every catalog item, one after another, into a still and a turntable strip and hands them
    to `window.saveThumbnail(fileName, dataUrl)`, which scripts/thumbnails.js exposes through puppeteer.
    Sets `window.thumbnailsDone` once the last item is saved.
    Opened by hand (`/3js-planner/scripts/thumbnails/` on the dev server) it renders without saving,
    which is handy for tuning the camera.
*/

const FOV = 30
// frame 0 looks at the item from the front right, a little from above
const VIEW_DIRECTION = new THREE.Vector3(1, 0.9, 1.6).normalize()
// space around the item's bounding sphere
const MARGIN = 1.05
const WEBP_QUALITY = 0.85

const createCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })

// the camera fits the item's bounding sphere; `<Center>` puts the item on the Y axis, so the sphere
// doesn't move as the item turns and every frame of the strip has the same scale
function fitCamera(camera, object) {
    const sphere = new THREE.Box3().setFromObject(object, true).getBoundingSphere(new THREE.Sphere())
    const distance = (sphere.radius / Math.sin(THREE.MathUtils.degToRad(FOV / 2))) * MARGIN

    camera.position.copy(sphere.center).addScaledVector(VIEW_DIRECTION, distance)
    camera.lookAt(sphere.center)
    camera.near = distance - sphere.radius * 1.5
    camera.far = distance + sphere.radius * 1.5
    camera.updateProjectionMatrix()
}

// draws the item turning, frame by frame, into one strip and saves it and its first frame
function Turntable({ id, onDone }) {
    const group = useRef(null)
    const get = useThree((state) => state.get)
    const done = useEffectEvent(onDone)

    // runs once the model has loaded and `<Center>` has placed it (its layout effect runs first)
    useEffect(() => {
        const { gl, scene, camera } = get()
        const object = group.current
        fitCamera(camera, object)

        const strip = createCanvas(THUMBNAIL_SIZE * TURNTABLE_FRAMES, THUMBNAIL_SIZE)
        const stripContext = strip.getContext('2d')
        for (let frame = 0; frame < TURNTABLE_FRAMES; frame++) {
            object.rotation.y = (frame / TURNTABLE_FRAMES) * Math.PI * 2
            gl.render(scene, camera)
            stripContext.drawImage(gl.domElement, frame * THUMBNAIL_SIZE, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE)
        }
        const still = createCanvas(THUMBNAIL_SIZE, THUMBNAIL_SIZE)
        still.getContext('2d').drawImage(strip, 0, 0)

        const save = (fileName, canvas) => window.saveThumbnail?.(fileName, canvas.toDataURL('image/webp', WEBP_QUALITY))
        Promise.all([save(thumbnailFile(id), still), save(turntableFile(id), strip)]).then(done)
    }, [id, get])

    return (
        <group ref={group}>
            <FurnitureModel model={id} />
        </group>
    )
}

export default function Thumbnails() {
    const [index, setIndex] = useState(0)
    const item = CATALOG[index]

    useEffect(() => {
        if (!item) window.thumbnailsDone = true
    }, [item])

    return (
        <div style={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE }}>
            {/* rendered by hand in Turntable, so no render loop. dpr 1: one canvas pixel per image pixel.
                preserveDrawingBuffer keeps each frame readable after gl.render */}
            <Canvas dpr={1} frameloop="never" gl={{ preserveDrawingBuffer: true }} camera={{ fov: FOV }}>
                {/* the room's lighting, on a transparent background */}
                <Suspense fallback={null}>
                    <Lights background={false} showHelper={false} />
                    {item && (
                        // keyed, so each item mounts a fresh Turntable once its model has loaded
                        <Suspense key={item.id} fallback={null}>
                            <Turntable id={item.id} onDone={() => setIndex((value) => value + 1)} />
                        </Suspense>
                    )}
                </Suspense>
            </Canvas>
        </div>
    )
}
