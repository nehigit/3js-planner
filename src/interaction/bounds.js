import * as THREE from 'three'

// object is described by its "center" and "halfSize" (Vector3s).

const AXES = ['x', 'y', 'z']

// overlaps smaller than this are rounding errors from keepInside (an object moved to `max - halfSize`
// can end up a hair past the edge)
const EPSILON = 1e-9

// the whole object is within the bounds (touching an edge counts as inside)
export function isInside(center, halfSize, bounds, axes) {
    return axes.every((i) => {
        const ax = AXES[i]
        return center[ax] - halfSize[ax] >= bounds.min[i] - EPSILON
            && center[ax] + halfSize[ax] <= bounds.max[i] + EPSILON
    })
}

// returns a copy of "center", moved so the object is fully inside the bounds
// if the object is wider than the bounds, the "min" edge wins
export function keepInside(center, halfSize, bounds, axes) {
    const kept = center.clone()
    axes.forEach((i) => {
        const ax = AXES[i]
        kept[ax] = THREE.MathUtils.clamp(kept[ax], bounds.min[i] + halfSize[ax], bounds.max[i] - halfSize[ax])
    })
    return kept
}
