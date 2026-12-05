import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATALOG, groupByCategory } from '../furniture/catalog'
import { TURNTABLE_FRAMES, thumbnailUrl, turntableUrl } from '../furniture/thumbnails'
import { preloadModel } from '../furniture/modelUrl'
import { usePlacementActions } from '../placement/placementContext'
import { LANGUAGES } from '../i18n'
import { formatMetres } from './formatMetres'
import DragGhost from './DragGhost'
import ItemDialog from './ItemDialog'
import './Catalog.css'

// the catalog is static, so group it once
const FOLDERS = groupByCategory(CATALOG)

// pixels a pressed tile has to move before it's dragged rather than clicked
const DRAG_THRESHOLD = 5

// Floating panel listing the furniture that can be added to the room,
// styled after the Leva GUI: title bar, search, folders of square tiles.
// A tile is dragged into the room to add the item, and clicked (or Enter) to open a popup about it.
export default function Catalog() {
    const { t } = useTranslation()
    const [collapsed, setCollapsed] = useState(false)
    // hidden slides the whole panel off-screen; it stays mounted so its state survives
    const [hidden, setHidden] = useState(false)
    const [query, setQuery] = useState('')
    // the item shown in the popup
    const [openItem, setOpenItem] = useState(null)

    // search matches the translated name, so it works in the language the user sees
    const needle = query.trim().toLowerCase()
    const folders = FOLDERS
        .map(([category, items]) => [
            category,
            items.filter((item) => matches(t(`furniture.${item.id}`), needle)),
        ])
        .filter(([, items]) => items.length > 0)

    return (
        <>
            <aside className={`catalog${hidden ? ' is-hidden' : ''}`} inert={hidden}>
                <div className="catalog-titlebar">
                    <button
                        type="button"
                        className="catalog-chevron"
                        aria-label={collapsed ? t('catalog.expand') : t('catalog.collapse')}
                        aria-expanded={!collapsed}
                        onClick={() => setCollapsed((value) => !value)}
                    >
                        <Chevron open={!collapsed} />
                    </button>
                    <span className="catalog-title">{t('catalog.title')}</span>
                    <LanguageSwitch />
                    <button
                        type="button"
                        className="catalog-hide"
                        aria-label={t('catalog.hide')}
                        onClick={() => setHidden(true)}
                    >
                        <Chevrons direction="left" />
                    </button>
                </div>
                {!collapsed && (
                    <>
                        <label className="catalog-search">
                            <SearchIcon />
                            <input
                                type="search"
                                placeholder={t('catalog.search')}
                                aria-label={t('catalog.searchLabel')}
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </label>
                        <p className="catalog-hint">{t('catalog.hint')}</p>
                        <div className="catalog-panel">
                            {folders.map(([category, items]) => (
                                // while searching every matching folder is shown open
                                <Folder
                                    key={category}
                                    title={t(`category.${category}`)}
                                    items={items}
                                    forceOpen={needle !== ''}
                                    onOpen={setOpenItem}
                                />
                            ))}
                            {folders.length === 0 && <p className="catalog-empty">{t('catalog.noMatches')}</p>}
                        </div>
                    </>
                )}
            </aside>
            {/* tab at the screen edge that brings the hidden panel back */}
            <button
                type="button"
                className={`catalog-tab${hidden ? ' is-visible' : ''}`}
                aria-label={t('catalog.show')}
                tabIndex={hidden ? 0 : -1}
                onClick={() => setHidden(false)}
            >
                <Chevrons direction="right" />
            </button>
            <DragGhost />
            <ItemDialog item={openItem} onClose={() => setOpenItem(null)} />
        </>
    )
}

function matches(name, needle) {
    return needle === '' || name.toLowerCase().includes(needle)
}

// PL/EN toggle in the title bar; i18next remembers the choice in localStorage
function LanguageSwitch() {
    const { t, i18n } = useTranslation()
    const current = i18n.resolvedLanguage
    const next = LANGUAGES.find((lng) => lng !== current)

    return (
        <button
            type="button"
            className="catalog-language"
            aria-label={t('language.switch')}
            onClick={() => i18n.changeLanguage(next)}
        >
            {t('language.short')}
        </button>
    )
}

function Folder({ title, items, forceOpen, onOpen }) {
    const [open, setOpen] = useState(true)
    const shown = open || forceOpen

    return (
        <section className="catalog-folder">
            <button
                type="button"
                className="catalog-folder-title"
                aria-expanded={shown}
                onClick={() => setOpen((value) => !value)}
            >
                <Chevron open={shown} />
                {title}
            </button>
            {shown && (
                <ul className="catalog-grid">
                    {items.map((item) => (
                        <li key={item.id}>
                            <CatalogTile item={item} onOpen={onOpen} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

// A press that moves DRAG_THRESHOLD pixels starts dragging the item into the room (PlacementProvider);
// one that doesn't is a click and opens the popup (`onOpen(item)`), as do Enter and Space.
// The pointer is captured on press, so the drag keeps reporting here wherever it goes and R3F's
// controls and hover effects in the scene stay quiet. The capture is released after the pointer-up
// or cancel, which ends the drag; this works even when it comes right after the drag started, before
// any effect could listen for it. The click a drag ends with is ignored.
// On touch a mostly vertical move is left to the browser, which scrolls the catalog (touch-action: pan-y).
function CatalogTile({ item, onOpen }) {
    const { t } = useTranslation()
    // only the actions: they never change, so a drag starting doesn't re-render every tile
    const { startDrag, endDrag } = usePlacementActions()
    // this tile's item is being dragged
    const [dragging, setDragging] = useState(false)
    // state rather than CSS :hover because the preview reacts to it too. Keyboard focus (focus-visible)
    // counts as hovering, but focus from a mouse press doesn't: the tile would keep turning after the
    // pointer left it, while it still has focus
    const [pointerOver, setPointerOver] = useState(false)
    const [keyboardFocus, setKeyboardFocus] = useState(false)
    const hovered = pointerOver || keyboardFocus
    // the popup was opened from here: the browser hands focus back to the tile when it closes,
    // which isn't the user moving to the tile
    const focusReturning = useRef(false)
    // where the current press started, until it becomes a drag or ends
    const press = useRef(null)
    // the current press became a drag, so the click it ends with isn't one
    const dragged = useRef(false)
    const [width, height, depth] = item.size
    const name = t(`furniture.${item.id}`)

    const handlePointerDown = (event) => {
        // the primary button (or a touch)
        if (event.button !== 0) return
        press.current = { x: event.clientX, y: event.clientY }
        dragged.current = false
        event.currentTarget.setPointerCapture(event.pointerId)
        // so the model is usually loaded by the time the pointer reaches the scene
        preloadModel(item.id)
    }

    const handlePointerMove = (event) => {
        const start = press.current
        if (!start) return
        const dx = event.clientX - start.x
        const dy = event.clientY - start.y
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        press.current = null
        if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return
        // false while another pointer is dragging
        if (!startDrag(item, event)) return
        dragged.current = true
        setDragging(true)
    }

    const handleClick = () => {
        if (dragged.current) {
            dragged.current = false
            return
        }
        // the popup covers the tile, so it's no longer hovered; no pointerleave says so
        setPointerOver(false)
        setKeyboardFocus(false)
        focusReturning.current = true
        onOpen(item)
    }

    const handleFocus = (event) => {
        if (focusReturning.current) {
            focusReturning.current = false
            return
        }
        setKeyboardFocus(event.currentTarget.matches(':focus-visible'))
    }

    return (
        <button
            type="button"
            className={`catalog-tile${dragging ? ' is-dragging' : ''}`}
            aria-label={t('catalog.tileLabel', {
                name,
                width: formatMetres(width),
                depth: formatMetres(depth),
                height: formatMetres(height),
            })}
            aria-description={t('catalog.hint')}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onLostPointerCapture={(event) => {
                press.current = null
                setDragging(false)
                endDrag(event.pointerId)
            }}
            onClick={handleClick}
            onPointerEnter={() => {
                // in case focus never came back from the popup
                focusReturning.current = false
                setPointerOver(true)
            }}
            onPointerLeave={() => setPointerOver(false)}
            onFocus={handleFocus}
            onBlur={() => setKeyboardFocus(false)}
        >
            <ItemPreview item={item} hovered={hovered} />
            <span className={`catalog-caption${hovered ? ' is-visible' : ''}`} aria-hidden="true">
                <span className="catalog-caption-name">{name}</span>
                <span className="catalog-caption-size">
                    <Dimension label={t('catalog.dimension.width')} value={width} />
                    <Dimension label={t('catalog.dimension.depth')} value={depth} />
                    <Dimension label={t('catalog.dimension.height')} value={height} />
                </span>
            </span>
        </button>
    )
}

// Pre-rendered images (see src/furniture/thumbnails.js): the still, and while `hovered` the
// turntable strip stepped through in CSS. The strip only downloads on the first hover, then stays
// mounted (hidden) so the next hover starts at once. Its frame 0 is the still, so the swap doesn't show.
// The images are decorative: the tile's aria-label names the item.
function ItemPreview({ item, hovered }) {
    const [turntableLoaded, setTurntableLoaded] = useState(false)
    const turning = hovered && turntableLoaded

    return (
        <span
            className={`catalog-preview${hovered ? ' is-hovered' : ''}`}
            style={{ '--frames': TURNTABLE_FRAMES }}
        >
            <img
                className="catalog-thumbnail"
                src={thumbnailUrl(item.id)}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                hidden={turning}
            />
            {(hovered || turntableLoaded) && (
                <img
                    className="catalog-turntable"
                    src={turntableUrl(item.id)}
                    alt=""
                    draggable={false}
                    hidden={!turning}
                    onLoad={() => setTurntableLoaded(true)}
                />
            )}
        </span>
    )
}

function Dimension({ label, value }) {
    return (
        <span className="catalog-dimension">
            <span className="catalog-dimension-label">{label}</span>
            {formatMetres(value)}
        </span>
    )
}

function Chevron({ open }) {
    return (
        <svg
            className="catalog-chevron-icon"
            width="9"
            height="5"
            viewBox="0 0 9 5"
            aria-hidden="true"
            style={{ transform: open ? 'none' : 'rotate(-90deg)' }}
        >
            <path d="M0 0h9L4.5 5z" fill="currentColor" />
        </svg>
    )
}

// double chevron, pointing left (hide) or right (show)
function Chevrons({ direction }) {
    return (
        <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            aria-hidden="true"
            style={{ transform: direction === 'right' ? 'scaleX(-1)' : 'none' }}
        >
            <path
                d="M5 1L1 5l4 4M9 1L5 5l4 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

function SearchIcon() {
    return (
        <svg className="catalog-search-icon" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7.8 7.8L11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}
