// `npm run thumbnails`: renders the catalog previews into public/thumbnails/ (see src/furniture/thumbnails.js).
// Starts the Vite dev server, opens scripts/thumbnails/ in headless Chromium and collects the images
// the page renders. Re-run it after adding or changing a model, and commit the results.
// Uses the system Chromium; point CHROME_PATH at another Chrome/Chromium binary if needed.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'vite'
import puppeteer from 'puppeteer-core'
import { CATALOG } from '../src/furniture/catalog.js'
import { thumbnailFile, turntableFile } from '../src/furniture/thumbnails.js'

const OUT_DIR = path.join(import.meta.dirname, '../public/thumbnails')
const CHROME_PATH = process.env.CHROME_PATH ?? '/usr/bin/chromium'
const TIMEOUT = 5 * 60 * 1000

const expected = CATALOG.flatMap(({ id }) => [thumbnailFile(id), turntableFile(id)])
// file name -> image; written only after the server is closed, because vite-plugin-restart
// restarts the server when anything in public/ changes
const files = new Map()

const server = await createServer({ server: { open: false } })
let browser
try {
    await server.listen()
    const url = new URL('scripts/thumbnails/', server.resolvedUrls.local[0]).href

    // without a GPU, Chromium needs this flag to fall back to software WebGL
    browser = await puppeteer.launch({ executablePath: CHROME_PATH, args: ['--enable-unsafe-swiftshader'] })
    const page = await browser.newPage()

    // the first error on the page fails the run instead of waiting for the timeout
    const failed = new Promise((_, reject) => {
        page.on('pageerror', reject)
        page.on('console', (message) => {
            if (message.type() !== 'error') return
            const { url } = message.location()
            reject(new Error(url ? `${message.text()}: ${url}` : message.text()))
        })
    })
    failed.catch(() => {}) // errors after the run are not ours to report

    await page.exposeFunction('saveThumbnail', (fileName, dataUrl) => {
        files.set(fileName, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'))
        // progress on one line in a terminal; just the total otherwise
        if (process.stdout.isTTY) process.stdout.write(`\rRendered ${files.size}/${expected.length}`)
    })

    await page.goto(url)
    await Promise.race([page.waitForFunction('window.thumbnailsDone', { timeout: TIMEOUT }), failed])
    if (process.stdout.isTTY) process.stdout.write('\n')
} finally {
    await browser?.close()
    await server.close()
}

const missing = expected.filter((fileName) => !files.has(fileName))
if (missing.length > 0) throw new Error(`The page didn't render: ${missing.join(', ')}`)

await rm(OUT_DIR, { recursive: true, force: true })
await mkdir(OUT_DIR, { recursive: true })
let bytes = 0
for (const [fileName, data] of files) {
    await writeFile(path.join(OUT_DIR, fileName), data)
    bytes += data.length
}
console.log(`Wrote ${files.size} files (${(bytes / 1024 / 1024).toFixed(1)} MB) to public/thumbnails/`)
