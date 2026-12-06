import { useRef, useState } from 'react'
import { DragControls } from '@react-three/drei'
import * as THREE from 'three'
import useHoverCursor from './useHoverCursor'
import useSoftBounds from './useSoftBounds'
import { BoundsContext } from './boundsContext'

const PLANES = {
    xz: { axisLock: 'y', axes: [0, 2] },
    xy: { axisLock: 'z', axes: [0, 1] },
    yz: { axisLock: 'x', axes: [1, 2] },
}

const toDragLimits = (bounds, axes) =>
    [0, 1, 2].map((i) => axes.includes(i) ? [bounds.min[i], bounds.max[i]] : undefined)


export default function Draggable({
    plane = 'xz',
    defaultPosition = [0, 0, 0],
    bounds, // soft limit, the object fades while outside and snaps fully in or out on drop
    boundsMargin = 0, // thickness of the bounds' edges (walls): an object snapped outside clears it too
    hardBounds, // hard clamp of the object's center
    outOfBoundsOpacity = 0.4,
    enabled = true,
    onDrag,
    children,
}) {

    const ref = useRef(null)
    const [initialMatrix] = useState(() => new THREE.Matrix4().makeTranslation(...defaultPosition))
    const [, setHovered] = useHoverCursor(enabled)
    const { axisLock, axes } = PLANES[plane]

    const { beginDrag, updateFade, settle } = useSoftBounds(ref, {
        bounds,
        margin: boundsMargin,
        axes,
        fadedOpacity: outOfBoundsOpacity,
        onSnap: onDrag,
    })
    // for nested components that change the object's footprint (rotation)
    const boundsCheck = { updateFade, settle }

    const handleDrag = (localMatrix) => {
        updateFade()
        onDrag?.(new THREE.Vector3().setFromMatrixPosition(localMatrix))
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
                axisLock={axisLock}
                dragLimits={hardBounds && toDragLimits(hardBounds, axes)}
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
