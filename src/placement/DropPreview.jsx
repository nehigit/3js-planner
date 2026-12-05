import { Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Box, Edges } from '@react-three/drei'
import * as THREE from 'three'
import FurnitureModel from '../furniture/FurnitureModel'
import { keepInside } from '../interaction/bounds'
import setGroupOpacity from '../interaction/setGroupOpacity'
import { usePlacement, usePlacementActions } from './placementContext'

const PREVIEW_OPACITY = 0.75
const FOOTPRINT_COLOR = '#007bff' // the catalog's accent
const DAMPING = 25
// the plane the floor is dragged over: XZ, the axes Draggable moves furniture on
const AXES = [0, 2]
// a distance well beyond the room, to cast a ray back from
const FAR = 1000

const clampInto = (point, room) => {
    AXES.forEach((i) => point.setComponent(i, THREE.MathUtils.clamp(point.getComponent(i), room.min[i], room.max[i])))
    return point
}

// The point on the room's floor that a ray from the camera points at, or null if it doesn't point
// into the room (furniture is only dropped inside it).
// - A ray that leaves the room through a wall points at the inside of that wall: the floor it reaches
//   is behind the wall, but the item is meant to stand against the wall, inside.
// - A point on the floor within `margin` (the walls' thickness) of the room, at the foot of a wall,
//   counts as that wall's edge.
function roomFloorPoint(ray, room, margin) {
    const floorY = room.min[1]
    const box = new THREE.Box3(new THREE.Vector3(...room.min), new THREE.Vector3(...room.max))
    // the first hit of the reversed ray, coming back from beyond the room, is where this one leaves it
    const back = new THREE.Ray(ray.at(FAR, new THREE.Vector3()), ray.direction.clone().negate())
    const exit = ray.intersectsBox(box) ? back.intersectBox(box, new THREE.Vector3()) : null
    if (exit && exit.y > floorY && exit.y < room.max[1]) return clampInto(exit.setY(floorY), room)

    const hit = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -floorY), new THREE.Vector3())
    if (!hit) return null
    const inRoom = AXES.every((i) => {
        const value = hit.getComponent(i)
        return value >= room.min[i] - margin && value <= room.max[i] + margin
    })
    return inRoom ? clampInto(hit, room) : null
}

/*
    The item being dragged in from the catalog, shown where a drop would put it while the pointer
    points into the room. The pointer is captured by the catalog tile, so R3F gets no events during
    the drag: the window's pointer events are projected onto the floor by hand here.
    Items are only dropped inside the room, fully: the position is kept inside the walls, so the
    preview is exactly where the item will land; it glides there rather than jumping. Pointing at the
    inside of a wall puts the item against that wall (see roomFloorPoint).
    Where the pointer is goes to the provider as the drop zone (see placementContext); a release
    in the room calls `onPlace(id, position)`. `margin` is the walls' thickness.
*/
export default function DropPreview({ room, margin = 0, onPlace }) {
    const { drag } = usePlacement()
    const { setDropZone } = usePlacementActions()
    if (!drag) return null

    return <Preview drag={drag} room={room} margin={margin} onPlace={onPlace} onDropZoneChange={setDropZone} />
}

function Preview({ drag, room, margin, onPlace, onDropZoneChange }) {
    const { item, pointerId } = drag
    const [width, height, depth] = item.size
    const camera = useThree((state) => state.camera)
    const canvas = useThree((state) => state.gl.domElement)
    const [raycaster] = useState(() => new THREE.Raycaster())
    const group = useRef(null)
    // where the item would be dropped, or null while the pointer isn't pointing into the room
    const target = useRef(null)
    // whether the preview was shown last frame; it appears at the target rather than gliding in
    const shown = useRef(false)
    // last value sent to `onDropZoneChange`, so it's only called on a change
    const reportedZone = useRef(null)

    // the drop zone for a pointer at (x, y) on the page and, in the room, the drop position
    const locate = useEffectEvent((x, y) => {
        // the catalog and other panels float over the canvas and hide the scene below them
        if (document.elementFromPoint(x, y) !== canvas) return { zone: null, position: null }

        const rect = canvas.getBoundingClientRect()
        const pointer = new THREE.Vector2(
            ((x - rect.left) / rect.width) * 2 - 1,
            -((y - rect.top) / rect.height) * 2 + 1,
        )
        raycaster.setFromCamera(pointer, camera)
        const point = roomFloorPoint(raycaster.ray, room, margin)
        if (!point) return { zone: 'outside', position: null }

        const halfSize = new THREE.Vector3(width, height, depth).multiplyScalar(0.5)
        return { zone: 'room', position: keepInside(point, halfSize, room, AXES) }
    })

    const handleMove = useEffectEvent((event) => {
        const { zone, position } = locate(event.clientX, event.clientY)
        target.current = position
        if (zone === reportedZone.current) return
        reportedZone.current = zone
        onDropZoneChange(zone)
    })

    // the drop; the position comes from the release itself
    const handleRelease = useEffectEvent((event) => {
        const { position } = locate(event.clientX, event.clientY)
        if (position) onPlace(item.id, position.toArray())
    })

    useEffect(() => {
        const move = (event) => {
            if (event.pointerId === pointerId) handleMove(event)
        }
        const release = (event) => {
            if (event.pointerId === pointerId) handleRelease(event)
        }
        // the drag ends (and this unmounts) on the tile's lostpointercapture, which follows the pointer-up
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', release)
        return () => {
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', release)
            onDropZoneChange(null)
        }
    }, [pointerId, onDropZoneChange])

    useFrame((_, delta) => {
        const object = group.current
        const goal = target.current
        object.visible = goal !== null
        if (!goal) {
            shown.current = false
            return
        }
        if (!shown.current) {
            object.position.copy(goal)
            shown.current = true
            return
        }
        // the delta is capped so a tab that was in the background doesn't jump
        const step = Math.min(delta, 0.1)
        object.position.set(
            THREE.MathUtils.damp(object.position.x, goal.x, DAMPING, step),
            goal.y,
            THREE.MathUtils.damp(object.position.z, goal.z, DAMPING, step),
        )
    })

    return (
        <group ref={group} visible={false}>
            {/* the footprint just above the floor so it doesn't z-fight with it. its outline is drawn
                through everything, so the spot stays visible behind a wall */}
            <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
                <planeGeometry args={[width, depth]} />
                <meshBasicMaterial color={FOOTPRINT_COLOR} transparent opacity={0.2} depthWrite={false} />
                <Edges color={FOOTPRINT_COLOR} lineWidth={2} depthTest={false} renderOrder={1} />
            </mesh>
            {/* usually loaded already: the tile preloads the model when it's pressed */}
            <Suspense fallback={<Placeholder size={item.size} />}>
                <FadedModel model={item.id} />
            </Suspense>
        </group>
    )
}

// the model, a little see-through so it reads as not placed yet. FurnitureModel gives each
// instance its own materials so fading it doesn't fade the placed copies
function FadedModel({ model }) {
    const group = useRef(null)
    useEffect(() => {
        setGroupOpacity(group.current, PREVIEW_OPACITY)
    }, [])

    return (
        <group ref={group}>
            <FurnitureModel model={model} />
        </group>
    )
}

// stands in for the model while it loads: a box of the item's size, on the floor
function Placeholder({ size }) {
    return (
        <Box args={size} position-y={size[1] / 2}>
            <meshStandardMaterial color={FOOTPRINT_COLOR} transparent opacity={0.3} depthWrite={false} />
        </Box>
    )
}
