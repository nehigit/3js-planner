import { useEffect, useRef, useState } from 'react'
import { PlacementActionsContext, PlacementContext } from './placementContext'

/*
    Owns the drag of a catalog item into the room (the catalog starts it, the scene's DropPreview
    places the item). Only what changes rarely is state; pointer positions are followed by the
    ghost (DOM) and the preview (Three) themselves.
    The catalog tile ends the drag when it loses the pointer (released or cancelled), and Escape
    cancels it. A release over the floor is handled by DropPreview, which listens for the pointer-up.
*/
export default function PlacementProvider({ children }) {
    const [drag, setDrag] = useState(null)
    const [dropZone, setDropZone] = useState(null)
    // the pointer dragging, or null: lets the actions check the drag without depending on its state
    const dragPointer = useRef(null)

    // created once, so their context never changes and the tiles using them don't re-render on a drag
    const [actions] = useState(() => ({
        startDrag(item, event) {
            if (dragPointer.current !== null) return false
            dragPointer.current = event.pointerId
            setDropZone(null)
            setDrag({ item, pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY })
            return true
        },
        endDrag(pointerId) {
            if (pointerId !== dragPointer.current) return
            dragPointer.current = null
            setDrag(null)
        },
        setDropZone,
    }))

    useEffect(() => {
        if (!drag) return
        const cancelOnEscape = (event) => {
            if (event.key === 'Escape') actions.endDrag(drag.pointerId)
        }
        // a grabbing cursor everywhere, over the catalog and the scene alike (see Catalog.css)
        const root = document.documentElement
        root.classList.add('is-placing')
        window.addEventListener('keydown', cancelOnEscape)
        return () => {
            root.classList.remove('is-placing')
            window.removeEventListener('keydown', cancelOnEscape)
        }
    }, [drag, actions])

    // a not-allowed cursor where the item can't be dropped
    const outside = drag !== null && dropZone === 'outside'
    useEffect(() => {
        document.documentElement.classList.toggle('is-placing-outside', outside)
    }, [outside])

    return (
        <PlacementActionsContext value={actions}>
            <PlacementContext value={{ drag, dropZone }}>
                {children}
            </PlacementContext>
        </PlacementActionsContext>
    )
}
