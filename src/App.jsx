import { Suspense, useState } from 'react'
import { OrbitControls } from '@react-three/drei'
import Lights from './scene/Lights'
import ResizableRoom from './room/ResizableRoom'
import { WALL_THICKNESS } from './room/Room'
import Draggable from './interaction/Draggable'
import Selectable from './interaction/Selectable'
import FurnitureModel from './furniture/FurnitureModel'
import DropPreview from './placement/DropPreview'

// interior of the room; walls are built outside it
const INITIAL_ROOM = {
    min: [0, 0, 0],
    max: [5, 3, 5],
}

// the camera orbits the initial room's center; it doesn't follow later resizes
const ORBIT_TARGET = INITIAL_ROOM.min.map((value, i) => (value + INITIAL_ROOM.max[i]) / 2)

// furniture in the room: `id` is the catalog entry, `uid` tells copies apart,
// `position` is only where the item starts (Draggable is uncontrolled)
const INITIAL_ITEMS = [
    { uid: 'couch', id: 'couch_pillows', position: [2.5, 0, 2.5] },
]

// a counter rather than crypto.randomUUID, which needs a secure context (the dev server is
// also reached over plain http on the LAN)
let nextUid = 1
const createUid = () => `item-${nextUid++}`


export default function App() {
    const [room, setRoom] = useState(INITIAL_ROOM)
    // uid of the item showing its rotation gizmo; one at a time
    const [selectedId, setSelectedId] = useState(null)
    const deselect = () => setSelectedId(null)
    const [items, setItems] = useState(INITIAL_ITEMS)

    // an item dropped from the catalog is selected, so it can be turned right away
    const place = (id, position) => {
        const uid = createUid()
        setItems((current) => [...current, { uid, id, position }])
        setSelectedId(uid)
    }

    return <>
        <color args={['ivory']} attach="background" />
        {/* makeDefault registers it in R3F state, so DragControls can pause it while dragging */}
        <OrbitControls makeDefault target={ORBIT_TARGET} />
        <axesHelper args={[10]} />

        {/* a click that hits nothing in here (the sky) deselects; the room reports its own clicks */}
        <group onPointerMissed={deselect}>
            {/* the rest of the scene doesn't wait for the HDRI and wall textures to load */}
            <Suspense fallback={null}>
                <Lights />
                <ResizableRoom room={room} onChange={setRoom} onClick={deselect} />
            </Suspense>

            {/* each item mounts once its model has loaded, so the Draggable's first bounds check
                measures it; a Suspense each, so a loading item doesn't hide the others */}
            {items.map(({ uid, id, position }) => (
                <Suspense key={uid} fallback={null}>
                    <Draggable bounds={room} boundsMargin={WALL_THICKNESS} defaultPosition={position}>
                        <Selectable
                            selected={selectedId === uid}
                            onSelect={(selected) => setSelectedId(selected ? uid : null)}
                        >
                            <FurnitureModel model={id} />
                        </Selectable>
                    </Draggable>
                </Suspense>
            ))}

            {/* the item being dragged in from the catalog */}
            <DropPreview room={room} margin={WALL_THICKNESS} onPlace={place} />
        </group>
    </>
}
