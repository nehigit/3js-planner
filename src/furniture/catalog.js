// Static furniture catalog. Placed furniture stores only the `id`, so an entry's
// size or look can change here without breaking rooms saved in localStorage.
// `id` is also the KayKit model's file name in public/models/furniture/ (see FurnitureModel).
// `size` is [width (x), height (y), depth (z)] in metres: the model's bounds at KAYKIT_SCALE.
// `category` groups entries into folders in the catalog UI.
// Names live in `src/i18n/*.json` under `furniture.<id>` and `category.<category>`,
// so this file stays language-free.
export const CATALOG = [
    { id: 'couch', category: 'seating', size: [2.00, 0.82, 1.07] },
    { id: 'couch_pillows', category: 'seating', size: [2.00, 0.82, 1.07] },
    { id: 'armchair', category: 'seating', size: [1.20, 0.82, 1.07] },
    { id: 'armchair_pillows', category: 'seating', size: [1.20, 0.82, 1.07] },
    { id: 'chair_A', category: 'seating', size: [0.50, 0.84, 0.56] },
    { id: 'chair_A_wood', category: 'seating', size: [0.50, 0.84, 0.56] },
    { id: 'chair_B', category: 'seating', size: [0.50, 0.84, 0.56] },
    { id: 'chair_B_wood', category: 'seating', size: [0.50, 0.84, 0.56] },
    { id: 'chair_C', category: 'seating', size: [0.50, 0.80, 0.62] },
    { id: 'chair_desk_A', category: 'seating', size: [0.47, 0.86, 0.61] },
    { id: 'chair_desk_B', category: 'seating', size: [0.72, 0.79, 0.61] },
    { id: 'chair_stool', category: 'seating', size: [0.50, 0.33, 0.50] },
    { id: 'chair_stool_wood', category: 'seating', size: [0.50, 0.33, 0.50] },
    { id: 'table_small', category: 'tables', size: [0.67, 0.67, 0.67] },
    { id: 'table_medium', category: 'tables', size: [1.33, 0.67, 1.33] },
    { id: 'table_medium_long', category: 'tables', size: [2.00, 0.67, 1.33] },
    { id: 'table_low', category: 'tables', size: [1.60, 0.33, 1.00] },
    { id: 'table_low_decorated', category: 'tables', size: [1.60, 0.70, 1.00] },
    { id: 'desk', category: 'desks', size: [2.00, 0.67, 1.00] },
    { id: 'desk_decorated', category: 'desks', size: [2.00, 1.46, 1.02] },
    { id: 'desk_large', category: 'desks', size: [2.67, 0.67, 1.00] },
    { id: 'desk_large_decorated', category: 'desks', size: [2.67, 1.46, 1.01] },
    { id: 'bed_single_A', category: 'bedroom', size: [1.07, 0.67, 2.00] },
    { id: 'bed_single_B', category: 'bedroom', size: [1.07, 0.67, 2.00] },
    { id: 'bed_double_A', category: 'bedroom', size: [2.07, 0.67, 2.00] },
    { id: 'bed_double_B', category: 'bedroom', size: [2.07, 0.67, 2.00] },
    { id: 'cabinet_small', category: 'storage', size: [0.67, 0.67, 0.67] },
    { id: 'cabinet_small_decorated', category: 'storage', size: [0.70, 1.08, 0.74] },
    { id: 'cabinet_medium', category: 'storage', size: [1.33, 0.67, 0.67] },
    { id: 'cabinet_medium_decorated', category: 'storage', size: [1.36, 1.22, 0.67] },
    { id: 'shelf_A_small', category: 'storage', size: [0.67, 0.27, 0.33] },
    { id: 'shelf_A_big', category: 'storage', size: [1.33, 0.27, 0.33] },
    { id: 'shelf_B_small', category: 'storage', size: [0.67, 0.27, 0.33] },
    { id: 'shelf_B_small_decorated', category: 'storage', size: [0.67, 0.67, 0.38] },
    { id: 'shelf_B_large', category: 'storage', size: [1.33, 0.27, 0.33] },
    { id: 'shelf_B_large_decorated', category: 'storage', size: [1.33, 0.55, 0.33] },
    { id: 'lamp_standing', category: 'lighting', size: [0.67, 1.68, 0.67] },
    { id: 'lamp_table', category: 'lighting', size: [0.67, 0.68, 0.67] },
    { id: 'lamp_desk', category: 'lighting', size: [0.35, 0.79, 0.73] },
    { id: 'lamp_desk_headphones', category: 'lighting', size: [0.47, 0.79, 0.73] },
    { id: 'rug_rectangle_A', category: 'rugs', size: [2.00, 0.07, 1.33] },
    { id: 'rug_rectangle_B', category: 'rugs', size: [2.00, 0.07, 1.33] },
    { id: 'rug_rectangle_stripes_A', category: 'rugs', size: [2.00, 0.07, 1.33] },
    { id: 'rug_rectangle_stripes_B', category: 'rugs', size: [2.00, 0.07, 1.33] },
    { id: 'rug_oval_A', category: 'rugs', size: [2.00, 0.07, 1.33] },
    { id: 'rug_oval_B', category: 'rugs', size: [2.00, 0.07, 1.33] },
    { id: 'monitor', category: 'electronics', size: [1.00, 0.73, 0.22] },
    { id: 'keyboard', category: 'electronics', size: [0.51, 0.11, 0.30] },
    { id: 'mouse', category: 'electronics', size: [0.18, 0.11, 0.23] },
    { id: 'mousepad_A', category: 'electronics', size: [0.53, 0.01, 0.40] },
    { id: 'mousepad_B', category: 'electronics', size: [0.53, 0.01, 0.40] },
    { id: 'mousepad_large_A', category: 'electronics', size: [0.93, 0.01, 0.53] },
    { id: 'mousepad_large_B', category: 'electronics', size: [0.93, 0.01, 0.53] },
    { id: 'gameconsole_handheld', category: 'electronics', size: [0.70, 0.12, 0.30] },
    { id: 'cactus_small_A', category: 'plants', size: [0.33, 0.37, 0.33] },
    { id: 'cactus_small_B', category: 'plants', size: [0.33, 0.37, 0.33] },
    { id: 'cactus_medium_A', category: 'plants', size: [0.59, 0.55, 0.56] },
    { id: 'cactus_medium_B', category: 'plants', size: [0.59, 0.55, 0.56] },
    { id: 'pictureframe_small_A', category: 'decor', size: [0.33, 0.40, 0.13] },
    { id: 'pictureframe_small_B', category: 'decor', size: [0.47, 0.29, 0.13] },
    { id: 'pictureframe_small_C', category: 'decor', size: [0.33, 0.33, 0.13] },
    { id: 'pictureframe_medium', category: 'decor', size: [0.47, 0.60, 0.13] },
    { id: 'pictureframe_large_A', category: 'decor', size: [0.67, 0.80, 0.13] },
    { id: 'pictureframe_large_B', category: 'decor', size: [1.33, 0.80, 0.13] },
    { id: 'pictureframe_standing_A', category: 'decor', size: [0.33, 0.41, 0.25] },
    { id: 'pictureframe_standing_B', category: 'decor', size: [0.47, 0.31, 0.24] },
    { id: 'pillow_A', category: 'decor', size: [0.43, 0.13, 0.33] },
    { id: 'pillow_B', category: 'decor', size: [0.43, 0.13, 0.33] },
    { id: 'book_single', category: 'decor', size: [0.17, 0.33, 0.24] },
    { id: 'book_set', category: 'decor', size: [0.52, 0.33, 0.24] },
    { id: 'cup', category: 'decor', size: [0.24, 0.31, 0.24] },
    { id: 'cup_pencils', category: 'decor', size: [0.24, 0.45, 0.24] },
    { id: 'mug_A', category: 'decor', size: [0.31, 0.16, 0.24] },
    { id: 'mug_B', category: 'decor', size: [0.33, 0.21, 0.24] },
]

export function getCatalogItem(id) {
    return CATALOG.find((item) => item.id === id)
}

// [[category, items], ...] in order of first appearance
export function groupByCategory(items) {
    const groups = new Map()
    for (const item of items) {
        if (!groups.has(item.category)) groups.set(item.category, [])
        groups.get(item.category).push(item)
    }
    return [...groups]
}
