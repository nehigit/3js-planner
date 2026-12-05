import { useEffect, useLayoutEffect, useRef } from 'react'
import { usePlacement } from '../placement/placementContext'
import { thumbnailUrl } from '../furniture/thumbnails'

// The item's thumbnail following the pointer while it's dragged out of the catalog. In the room it
// shrinks away: the scene shows the item itself there (DropPreview). It moves through its ref,
// not state, and never catches the pointer (see Catalog.css).
export default function DragGhost() {
    const { drag, dropZone } = usePlacement()
    const ghost = useRef(null)
    // the last pointer move, also from before the ghost mounted: a fast pointer has usually moved on
    // from where the drag started by the time the ghost is rendered
    const lastMove = useRef(null)
    // the pointer dragging, while the ghost is shown
    const dragPointer = useRef(null)

    const moveTo = (x, y) => {
        ghost.current.style.translate = `${x}px ${y}px`
    }

    // always listening, so `lastMove` is there when a drag starts
    useEffect(() => {
        const follow = (event) => {
            lastMove.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
            if (event.pointerId === dragPointer.current) moveTo(event.clientX, event.clientY)
        }
        window.addEventListener('pointermove', follow)
        return () => window.removeEventListener('pointermove', follow)
    }, [])

    // a layout effect, so the ghost is in place before its first paint
    useLayoutEffect(() => {
        if (!drag) return
        const last = lastMove.current
        if (last?.pointerId === drag.pointerId) moveTo(last.x, last.y)
        else moveTo(drag.clientX, drag.clientY)
        dragPointer.current = drag.pointerId
        return () => {
            dragPointer.current = null
        }
    }, [drag])

    if (!drag) return null

    return (
        <div ref={ghost} className={`drag-ghost${dropZone === 'room' ? ' is-hidden' : ''}`} aria-hidden="true">
            <img className="drag-ghost-card" src={thumbnailUrl(drag.item.id)} alt="" draggable={false} />
        </div>
    )
}
