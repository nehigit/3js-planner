import { createContext, useContext } from 'react'

// Shared by the catalog (DOM, outside the Canvas) and the scene while an item is dragged from the
// catalog into the room (see PlacementProvider). The Canvas forwards it to the scene.
// Two contexts, so the catalog tiles, which only start and end drags, don't re-render when one starts.

// The drag's state:
// - `drag`: the catalog item being dragged, the pointer dragging it and where the drag started; null otherwise
// - `dropZone`: what the pointer is over, reported by the scene (DropPreview) through `setDropZone`:
//   'room' (the item can be dropped; the scene shows it there), 'outside' (the rest of the scene,
//   where it can't be dropped), or null (not the scene, e.g. the catalog)
export const PlacementContext = createContext(null)

// Functions that never change:
// - `startDrag(item, pointerEvent)`: returns false (and does nothing) while another drag is going on
// - `endDrag(pointerId)`: called by the catalog tile, which holds the pointer
// - `setDropZone(zone)`
export const PlacementActionsContext = createContext(null)

export const usePlacement = () => useContext(PlacementContext)
export const usePlacementActions = () => useContext(PlacementActionsContext)
