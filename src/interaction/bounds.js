import * as THREE from 'three'

// object is described by its "center" and "halfSize" (Vector3s).

const AXES = ['x', 'y', 'z']

export function isOutside(position, bounds, axes) {
    return axes.some((i) => {
        const value = position[AXES[i]]
        return value < bounds.min[i] || value > bounds.max[i]
    })
}

// "margin" is the thickness of the edges (the walls around a room): an object outside the bounds has to
// clear it too, otherwise it would sit inside the wall and z-fight with it

// overlaps smaller than this are rounding errors from a previous snap (an object snapped to
// `lo - margin - halfSize` can end up a hair short of the edge)
const EPSILON = 1e-9

// check if the object overlaps the bounds plus their margin on axis "i" (just touching doesn't count)
function overlapsOnAxis(center, halfSize, bounds, margin, i) {
    const ax = AXES[i]
    return center[ax] - halfSize[ax] < bounds.max[i] + margin - EPSILON
        && center[ax] + halfSize[ax] > bounds.min[i] - margin + EPSILON
}

// moves "center" so an object of "halfSize" sits fully inside or fully outside each edge (and its margin)
// if the object is wider than the bounds, the `hi` edge wins.
function snapAxis(center, halfSize, lo, hi, margin) {
    let c = center

    if (c > lo) { if (c - halfSize < lo) c = lo + halfSize }
    else        { if (c + halfSize > lo - margin) c = lo - margin - halfSize }

    if (c < hi) { if (c + halfSize > hi) c = hi - halfSize }
    else        { if (c - halfSize < hi + margin) c = hi + margin + halfSize }

    return c
}

// an edge only counts if the object overlaps the bounds (with their margin) on the other axes,
// so an object beside the bounds isn't moved along them
export function snapToBounds(center, halfSize, bounds, axes, margin = 0) {
    const snapped = center.clone()
    axes.forEach((i) => {
        const reachesEdge = axes.every((j) => j === i || overlapsOnAxis(snapped, halfSize, bounds, margin, j))
        if (!reachesEdge) return

        const ax = AXES[i]
        snapped[ax] = snapAxis(snapped[ax], halfSize[ax], bounds.min[i], bounds.max[i], margin)
    })
    return snapped
}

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
