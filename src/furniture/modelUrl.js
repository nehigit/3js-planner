import { useGLTF } from '@react-three/drei'

// in public/, not src/assets: a .gltf loads its .bin and the shared texture by relative path,
// and Vite wouldn't copy those along with an imported .gltf. BASE_URL keeps it working under /3js-planner/
export const modelUrl = (model) => `${import.meta.env.BASE_URL}models/furniture/${model}.gltf`

// starts loading a model ahead of time (e.g. when a catalog tile is pressed), so it doesn't suspend later
export const preloadModel = (model) => useGLTF.preload(modelUrl(model))
