// Pre-rendered catalog previews in public/thumbnails/, made by `npm run thumbnails`
// (scripts/thumbnails.js) and checked in CI by `npm run check:thumbnails`.
// Per catalog item: a still image, and a turntable strip of TURNTABLE_FRAMES frames side by side,
// each frame turned a further 360° / TURNTABLE_FRAMES around Y. Frame 0 is the still.

// frames per turntable strip
export const TURNTABLE_FRAMES = 16

// width and height of the still and of each strip frame, in pixels
export const THUMBNAIL_SIZE = 192

export const thumbnailFile = (id) => `${id}.webp`
export const turntableFile = (id) => `${id}_turntable.webp`

// BASE_URL keeps it working under /3js-planner/; read inside the functions so Node scripts
// can import this file for the constants and file names
export const thumbnailUrl = (id) => `${import.meta.env.BASE_URL}thumbnails/${thumbnailFile(id)}`
export const turntableUrl = (id) => `${import.meta.env.BASE_URL}thumbnails/${turntableFile(id)}`
