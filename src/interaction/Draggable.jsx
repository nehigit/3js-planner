import { useRef, useState } from 'react'
import { DragControls } from '@react-three/drei'
import * as THREE from 'three'
import useHoverCursor from './useHoverCursor'
import useKeepInside from './useKeepInside'
import { BoundsContext } from './boundsContext'

const PLANES = {
    xz: { axisLock: 'y', axes: [0, 2] },
    xy: { axisLock: 'z', axes: [0, 1] },
    yz: { axisLock: 'x', axes: [1, 2] },
}


export default function Draggable({
    plane = 'xz',
    defaultPosition = [0, 0, 0],
    bounds, // the object is kept fully inside; dragged past an edge, it slides along it
    outOfBoundsOpacity = 0.4, // while a nested change (rotation) pushes it over an edge
    enabled = true,
    onDrag,
    children,
}) {

    const ref = useRef(null)
    const [initialMatrix] = useState(() => new THREE.Matrix4().makeTranslation(...defaultPosition))
    const [, setHovered] = useHoverCursor(enabled)
    const { axisLock, axes } = PLANES[plane]

    const { beginDrag, drag, updateFade, settle } = useKeepInside(ref, {
        bounds,
        axes,
        fadedOpacity: outOfBoundsOpacity,
        onMove: onDrag,
    })
    // for nested components that change the object's footprint (rotation)
    const boundsCheck = { updateFade, settle }

    // DragControls is controlled (autoTransform off): it reports where the pointer would put the object
    // and useKeepInside moves it to the closest position inside the bounds
    const handleDrag = (localMatrix) => {
        drag(new THREE.Vector3().setFromMatrixPosition(localMatrix))
    }

    // DragControls doesn't stop the press, so overlapping items behind would start dragging too (and,
    // since its drag offset is shared between instances, jump onto this one). It's stopped once it
    // bubbles past DragControls, which has captured the pointer by then: R3F only lets an object
    // capturing the pointer stop it, hence the capture here as well. It's released right away: kept
    // until the click, it would keep Selectable from stopping the click, which would then reach the
    // room behind and deselect the item.
    const claimPress = (event) => {
        event.target.setPointerCapture(event.pointerId)
        event.stopPropagation()
        event.target.releasePointerCapture(event.pointerId)
    }

    return (
        <group onPointerDown={claimPress}>
            <DragControls
                ref={ref}
                matrix={initialMatrix}
                autoTransform={false}
                axisLock={axisLock}
                dragConfig={{ enabled }}
                onHover={setHovered}
                onDrag={handleDrag}
                onDragEnd={settle}
            >
                {/* measured on pointer down rather than in onDragStart, which DragControls only fires once the
                    pointer has moved; by then press feedback (Selectable) may have shrunk the object */}
                <group onPointerDown={beginDrag}>
                    <BoundsContext value={boundsCheck}>
                        {children}
                    </BoundsContext>
                </group>
            </DragControls>
        </group>
    )
}
