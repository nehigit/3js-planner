// `npm run check:thumbnails` (runs in CI): every catalog item has its still and turntable
// in public/thumbnails/, and there are no leftovers from removed items
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { CATALOG } from '../src/furniture/catalog.js'
import { thumbnailFile, turntableFile } from '../src/furniture/thumbnails.js'

const DIR = path.join(import.meta.dirname, '../public/thumbnails')

const expected = new Set(CATALOG.flatMap(({ id }) => [thumbnailFile(id), turntableFile(id)]))
const present = new Set(await readdir(DIR).catch(() => []))

const missing = [...expected].filter((fileName) => !present.has(fileName))
const stale = [...present].filter((fileName) => !expected.has(fileName))

if (missing.length > 0) console.error(`Missing thumbnails:\n  ${missing.join('\n  ')}`)
if (stale.length > 0) console.error(`Thumbnails of items no longer in the catalog:\n  ${stale.join('\n  ')}`)
if (missing.length > 0 || stale.length > 0) {
    console.error('Run `npm run thumbnails` and commit public/thumbnails/.')
    process.exit(1)
}
console.log(`Thumbnails OK: ${expected.size} files for ${CATALOG.length} catalog items`)
