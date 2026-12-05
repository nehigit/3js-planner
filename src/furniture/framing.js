import * as THREE from 'three'

// How a catalog item is framed, shared by the thumbnails (scripts/thumbnails/) and the item popup's
// viewer (src/ui/ItemDialog.jsx), so the model opens in the popup exactly as its thumbnail shows it.

export const FRAMING_FOV = 30
// from the front right, a little from above
const VIEW_DIRECTION = new THREE.Vector3(1, 0.9, 1.6).normalize()
// space around the item's bounding sphere
const MARGIN = 1.05

// Points `camera` (a perspective camera with FRAMING_FOV, square or wider) at `object`, fitting its
// bounding sphere in the view. `<Center>` (in FurnitureModel) puts an item on the Y axis, so the sphere
// doesn't move as the item turns. Returns the sphere and the camera's distance from its center;
// the caller sets the camera's near/far planes.
export function fitCamera(camera, object) {
    const sphere = new THREE.Box3().setFromObject(object, true).getBoundingSphere(new THREE.Sphere())
    const distance = (sphere.radius / Math.sin(THREE.MathUtils.degToRad(FRAMING_FOV / 2))) * MARGIN

    camera.position.copy(sphere.center).addScaledVector(VIEW_DIRECTION, distance)
    camera.lookAt(sphere.center)
    return { sphere, distance }
}
