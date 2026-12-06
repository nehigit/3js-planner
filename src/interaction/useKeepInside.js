import { useEffect, useEffectEvent, useRef } from 'react'
import * as THREE from 'three'
import { isInside, keepInside } from './bounds'
import setGroupOpacity from './setGroupOpacity'

const positionOf = (object) => new THREE.Vector3().setFromMatrixPosition(object.matrix)

// world-aligned half size. `precise` measures the transformed vertices, not each geometry's own
// bounding box: a rotated geometry box is up to √2 too wide (a turned sphere would stop short of the wall)
const halfSizeOf = (object) => {
    object.updateWorldMatrix(true, true)
    return new THREE.Box3().setFromObject(object, true).getSize(new THREE.Vector3()).multiplyScalar(0.5)
}


/*
    Keeps the object fully inside `bounds`, at the closest position to where it's moved.
    - `drag(position)` moves it there, so past an edge it slides along it.
    - Something nested can change its footprint (rotation) and push it over an edge. It fades
      while it is (`updateFade()`), and `settle()` moves it back inside. An object bigger than
      the bounds stays faded.
    - When `bounds` change, it's moved inside the new ones.
    Every move is reported through `onMove`.
*/
export default function useKeepInside(objectRef, { bounds, axes, fadedOpacity, onMove }) {
    const faded = useRef(false)
    // half size measured when the object is pressed, so the drag keeps it inside by its real size
    // even while it's visually shrunk by press feedback (see Selectable); null otherwise
    const dragHalfSize = useRef(null)
    const currentHalfSize = () => dragHalfSize.current ?? halfSizeOf(objectRef.current)

    const updateFade = () => {
        const object = objectRef.current
        const invalid = !!bounds && !isInside(positionOf(object), currentHalfSize(), bounds, axes)
        if (invalid === faded.current) return
        faded.current = invalid
        setGroupOpacity(object, invalid ? fadedOpacity : 1)
    }

    // moves the object to the closest position inside, reporting it if that's a change
    const moveTo = (position) => {
        const object = objectRef.current
        const next = bounds ? keepInside(position, currentHalfSize(), bounds, axes) : position
        if (next.equals(positionOf(object))) return

        object.matrix.setPosition(next)
        onMove?.(next)
    }

    const fit = () => {
        moveTo(positionOf(objectRef.current))
        updateFade()
    }

    const beginDrag = () => {
        dragHalfSize.current = halfSizeOf(objectRef.current)
    }

    const drag = (position) => {
        moveTo(position)
        updateFade()
    }

    const settle = () => {
        fit()
        dragHalfSize.current = null
    }

    // an Effect Event reads the latest props without making them re-trigger the effect
    const onBoundsChange = useEffectEvent(fit)
    useEffect(() => {
        onBoundsChange()
    }, [bounds])

    return { beginDrag, drag, updateFade, settle }
}
