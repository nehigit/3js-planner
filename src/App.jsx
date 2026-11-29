import { Suspense, useState } from 'react'
import { OrbitControls } from '@react-three/drei'
import Lights from './scene/Lights'
import ResizableRoom from './room/ResizableRoom'
import { WALL_THICKNESS } from './room/Room'
import Draggable from './interaction/Draggable'
import Selectable from './interaction/Selectable'
import FurnitureModel from './furniture/FurnitureModel'

// interior of the room; walls are built outside it
const INITIAL_ROOM = {
    min: [0, 0, 0],
    max: [5, 3, 5],
}

// the camera orbits the initial room's center; it doesn't follow later resizes
const ORBIT_TARGET = INITIAL_ROOM.min.map((value, i) => (value + INITIAL_ROOM.max[i]) / 2)


export default function App() {
    const [room, setRoom] = useState(INITIAL_ROOM)
    // id of the item showing its rotation gizmo; one at a time
    const [selectedId, setSelectedId] = useState(null)
    const deselect = () => setSelectedId(null)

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

            {/* mounted once the model has loaded, so the Draggable's first bounds check measures it */}
            <Suspense fallback={null}>
                <Draggable bounds={room} boundsMargin={WALL_THICKNESS} defaultPosition={[2.5, 0, 2.5]}>
                    <Selectable
                        selected={selectedId === 'couch'}
                        onSelect={(selected) => setSelectedId(selected ? 'couch' : null)}
                    >
                        <FurnitureModel model="couch_pillows" />
                    </Selectable>
                </Draggable>
            </Suspense>
        </group>
    </>
}
