import { useRef } from 'react'
import { Environment, useHelper } from '@react-three/drei'
import * as THREE from 'three'
// `?url` because Vite doesn't treat .hdr as an asset by default
import hdri from '../assets/hdri/citrus_orchard_road_puresky_2k.hdr?url'


// `background` shows the HDRI as the sky; `showHelper` draws the sun's helper.
// The thumbnail renderer (scripts/thumbnails/) turns both off to get the same lighting on a transparent background.
export default function Lights({ background = true, showHelper = true }) {
    const directionalLight = useRef(null)
    useHelper(showHelper && directionalLight, THREE.DirectionalLightHelper, 1)

    return (
        <>
            {/* image-based lighting; replaces the ambient light. Without `background` the scene's own background stays */}
            <Environment files={hdri} environmentIntensity={0.8} background={background} />
            <directionalLight ref={directionalLight} position={[1, 2, 3]} intensity={1.5} />
        </>
    )
}
