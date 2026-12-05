import { Center, Clone, useGLTF } from '@react-three/drei'
import { modelUrl } from './modelUrl'

// KayKit models are about 1.5 units to a metre
const KAYKIT_SCALE = 2 / 3

/*
    A KayKit Furniture Bits model (`model` is its file name), scaled to metres. Suspends while loading.
    - Centered on X/Z and standing on y = 0: the bounds checks take the group's position as the
      object's center, and the models' own pivots are a little off-center.
    - Each instance gets its own materials. useGLTF caches the scene and setGroupOpacity mutates
      materials in place, so with shared materials fading one copy would fade them all.
*/
export default function FurnitureModel({ model }) {
    const { scene } = useGLTF(modelUrl(model))

    return (
        <Center top>
            <Clone object={scene} deep="materialsOnly" scale={KAYKIT_SCALE} />
        </Center>
    )
}
