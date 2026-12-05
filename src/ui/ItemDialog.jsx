import { Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import FurnitureModel from '../furniture/FurnitureModel'
import { CATALOG } from '../furniture/catalog'
import { FRAMING_FOV, fitCamera } from '../furniture/framing'
import Lights from '../scene/Lights'
import { thumbnailUrl } from '../furniture/thumbnails'
import { formatMetres } from './formatMetres'
import './ItemDialog.css'

// ms after the app starts before the viewer warms up (see WarmUp), so it doesn't slow the room's own loading
const WARM_UP_DELAY = 2000

/*
    Popup with a closer look at a catalog item: a 3D model to turn and zoom, its name, category and size.
    It only shows the item; furniture is added by dragging a catalog tile into the room.
    Controlled: `item` (null when closed) and `onClose`. A modal <dialog>, so the browser handles the
    backdrop, focus and Escape; it also closes with its × button and a click on the backdrop.
    The 3D viewer stays mounted while the popup is closed (see ModelViewer), so the dialog does too:
    closed, it's hidden but keeps its size (ItemDialog.css).
*/
export default function ItemDialog({ item, onClose }) {
    const dialog = useRef(null)
    // whether the press of the current click was on the backdrop; a drag that rotated the model
    // and was released over the backdrop isn't a click there
    const pressedBackdrop = useRef(false)
    const open = item !== null

    useEffect(() => {
        const element = dialog.current
        if (open && !element.open) element.showModal()
        if (!open && element.open) element.close()
    }, [open])

    // the backdrop belongs to the <dialog> itself: its content fills the dialog, so only a press
    // on the backdrop targets it
    const onBackdrop = (event) => event.target === event.currentTarget

    return (
        <dialog
            ref={dialog}
            className="item-dialog"
            aria-labelledby="item-dialog-title"
            // Escape and close() both end up here
            onClose={onClose}
            onPointerDown={(event) => {
                pressedBackdrop.current = onBackdrop(event)
            }}
            onClick={(event) => {
                if (pressedBackdrop.current && onBackdrop(event)) onClose()
            }}
        >
            {item && <TitleBar item={item} onClose={onClose} />}
            <ModelViewer item={item} />
            {item && <ItemInfo item={item} />}
        </dialog>
    )
}

function TitleBar({ item, onClose }) {
    const { t } = useTranslation()

    return (
        <header className="item-dialog-titlebar">
            <h2 id="item-dialog-title" className="item-dialog-title">{t(`furniture.${item.id}`)}</h2>
            <button
                type="button"
                className="item-dialog-close"
                aria-label={t('itemDialog.close')}
                onClick={onClose}
            >
                <CloseIcon />
            </button>
        </header>
    )
}

function ItemInfo({ item }) {
    const { t } = useTranslation()
    const [width, height, depth] = item.size

    return (
        <footer className="item-dialog-info">
            <span className="item-dialog-category">{t(`category.${item.category}`)}</span>
            <dl className="item-dialog-size">
                <Dimension label={t('itemDialog.dimension.width')} value={width} />
                <Dimension label={t('itemDialog.dimension.depth')} value={depth} />
                <Dimension label={t('itemDialog.dimension.height')} value={height} />
            </dl>
            <p className="item-dialog-hint">{t('itemDialog.hint')}</p>
        </footer>
    )
}

// The model in a Canvas of its own: Drei's <View> would share the scene's canvas, which is drawn
// under the DOM panels. Only one popup is open at a time, so this is a second WebGL context at most.
// - The canvas is created once and kept, paused, while the popup is closed (`item` null). A new one
//   per popup took a moment to show the model: a fresh context compiles its shaders and processes the
//   environment lighting on its first frame. WarmUp does that ahead of the first open, too.
// - The canvas is hidden until it has drawn the current item, so a frame left from the previous one
//   never shows. If the model takes a while (its first download), the item's thumbnail stands in;
//   both are framed the same way.
function ModelViewer({ item }) {
    // id of the item the canvas has drawn since the popup opened
    const [drawnId, setDrawnId] = useState(null)
    const [shownItem, setShownItem] = useState(item)
    if (item !== shownItem) {
        setShownItem(item)
        setDrawnId(null)
    }
    const drawn = item !== null && drawnId === item.id
    const [warmUp, setWarmUp] = useState('waiting') // then 'running', then 'done'

    useEffect(() => {
        const timeout = setTimeout(() => setWarmUp('running'), WARM_UP_DELAY)
        return () => clearTimeout(timeout)
    }, [])

    return (
        <div className="item-dialog-viewer">
            {item && !drawn && (
                <img className="item-dialog-placeholder" src={thumbnailUrl(item.id)} alt="" draggable={false} />
            )}
            <Canvas
                camera={{ fov: FRAMING_FOV }}
                frameloop={item ? 'always' : 'never'}
                style={{ visibility: drawn ? 'visible' : 'hidden' }}
            >
                {/* the room's lighting, on the viewer's own background; loaded once */}
                <Suspense fallback={null}>
                    <Lights background={false} showHelper={false} />
                </Suspense>
                {warmUp === 'running' && !item && (
                    <Suspense fallback={null}>
                        <WarmUp model={CATALOG[0].id} onDone={() => setWarmUp('done')} />
                    </Suspense>
                )}
                {item && <ItemScene key={item.id} item={item} onDrawn={() => setDrawnId(item.id)} />}
            </Canvas>
        </div>
    )
}

// Compiles the viewer's shaders and processes its environment lighting with a model in the scene,
// while the popup is closed (the canvas isn't drawn then), so the first popup shows its model at once.
// KayKit models all share one kind of material, so any model will do.
function WarmUp({ model, onDone }) {
    const get = useThree((state) => state.get)
    const done = useEffectEvent(onDone)

    useEffect(() => {
        let cancelled = false
        const { gl, scene, camera } = get()
        gl.compileAsync(scene, camera).then(() => {
            if (!cancelled) done()
        })
        return () => {
            cancelled = true
        }
    }, [get])

    return <FurnitureModel model={model} />
}

// what the viewer shows for one item; mounted per popup
function ItemScene({ item, onDrawn }) {
    const controls = useRef(null)
    // radius of the item's bounding sphere; zoom limits scale with it, from a mouse to a large desk
    const radius = Math.hypot(...item.size) / 2

    return (
        <>
            {/* turn and zoom only: panning could lose the model. Before the model: when the model is
                already loaded both mount together, and FramedModel needs the controls' ref set
                (refs and layout effects run in tree order) */}
            <OrbitControls
                ref={controls}
                enablePan={false}
                minDistance={radius * 1.2}
                maxDistance={radius * 10}
            />
            <Suspense fallback={null}>
                <FramedModel model={item.id} controls={controls} onDrawn={onDrawn} />
                {/* rendered once: neither the model nor the floor moves, only the camera */}
                <ContactShadows frames={1} scale={radius * 4} far={Math.max(item.size[1], 0.1)} blur={2} opacity={0.5} />
            </Suspense>
        </>
    )
}

// The model, with the camera and the controls' target fitted to it before its first frame, as for its
// thumbnail (src/furniture/framing.js). Not Drei's <Bounds>: it always flies the camera in from where
// it was, and fits a box rather than the thumbnails' sphere, so the model would visibly zoom in.
// `onDrawn` is called on its first frame, which is drawn right after.
function FramedModel({ model, controls, onDrawn }) {
    const group = useRef(null)
    const get = useThree((state) => state.get)
    const reported = useRef(false)

    useLayoutEffect(() => {
        const { camera } = get()
        const { sphere, distance } = fitCamera(camera, group.current)
        // room to zoom (see the controls' limits)
        camera.near = distance / 100
        camera.far = distance * 100
        camera.updateProjectionMatrix()
        controls.current.target.copy(sphere.center)
        controls.current.update()
    }, [get, controls])

    useFrame(() => {
        if (reported.current) return
        reported.current = true
        onDrawn()
    })

    return (
        <group ref={group}>
            <FurnitureModel model={model} />
        </group>
    )
}

function Dimension({ label, value }) {
    const { t } = useTranslation()
    return (
        <div className="item-dialog-dimension">
            <dt>{label}</dt>
            <dd>{t('itemDialog.metres', { value: formatMetres(value) })}</dd>
        </div>
    )
}

function CloseIcon() {
    return (
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}
