// Assemble a clean static site directory for Render CDN hosting.
import { access, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { basename, join, resolve } from 'node:path'

const out = resolve(process.argv[2] || 'dist')

const gzipGuard = `<script>
// Pass through streams that a CDN or proxy has already decompressed in transit.
if (window.DecompressionStream) {
  const NativeDS = window.DecompressionStream
  window.DecompressionStream = class SafeDecompressionStream {
    constructor(format) {
      if (format !== 'gzip') return new NativeDS(format)
      let header = new Uint8Array(0), decided = false, passthrough = false, writer = null, pump = null
      function start(firstBytes, controller) {
        decided = true
        passthrough = !(firstBytes.length >= 3 && firstBytes[0] === 0x1f && firstBytes[1] === 0x8b && firstBytes[2] === 0x08)
        if (passthrough) {
          if (firstBytes.length) controller.enqueue(firstBytes)
          return
        }
        const ds = new NativeDS('gzip')
        writer = ds.writable.getWriter()
        const reader = ds.readable.getReader()
        pump = (async () => {
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            controller.enqueue(value)
          }
        })()
      }
      return new TransformStream({
        async transform(chunk, controller) {
          const bytes = ArrayBuffer.isView(chunk)
            ? new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength)
            : new Uint8Array(chunk)
          if (!decided) {
            const merged = new Uint8Array(header.length + bytes.length)
            merged.set(header)
            merged.set(bytes, header.length)
            if (merged.length < 3) {
              header = merged
              return
            }
            header = new Uint8Array(0)
            start(merged, controller)
            if (!passthrough) await writer.write(merged)
            return
          }
          if (passthrough) controller.enqueue(bytes)
          else await writer.write(bytes)
        },
        async flush(controller) {
          if (!decided && header.length) start(header, controller)
          if (writer) {
            await writer.close()
            await pump
          }
        }
      })
    }
  }
}
</script>
`

const redirectHtml = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The House</title>
<script>location.replace('./' + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0;url=./">
<body style="background:#10282b;color:#fff9e9;font:18px Georgia,serif;display:grid;place-content:center;min-height:100dvh;margin:0">
<p><a href="./" style="color:#f0d59f">Enter the House</a></p>
</body>
</html>
`

await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

for (const dir of ['src', 'vendor', 'assets', 'views']) {
  await cp(dir, join(out, dir), { recursive: true, filter: file => basename(file) !== 'leaves.gz' })
}
await cp('style.css', join(out, 'style.css'))
try {
  await access('Sculptures.png')
  await cp('Sculptures.png', join(out, 'Sculptures.png'))
} catch {}

// Use content URLs so a new rig never loads the previous costume from cache.
const assets = {}
for (const file of await readdir(join(out, 'assets'), { recursive: true })) {
  if (!/\.(gz|bin|jpg|glb)$/.test(file)) continue
  const digest = createHash('sha256').update(await readFile(join(out, 'assets', file))).digest('hex')
  assets[file] = 'assets/' + file + '?v=' + digest.slice(0, 16)
}
const assetMap = '<script>window.assets=' + JSON.stringify(assets).replaceAll('<', '\\u003c') + '</script>\n'
const entry = await readFile('index.html', 'utf8')
const marker = '<script type="module" src="src/main.js"></script>'
if (!entry.includes(marker)) {
  throw new Error('Expected module entry tag in index.html')
}
await writeFile(join(out, 'index.html'), entry.replace(marker, () => gzipGuard + assetMap + marker))
await writeFile(join(out, 'Open The House.html'), redirectHtml)
await writeFile(join(out, 'The House.html'), redirectHtml)

for (const required of [
  'index.html',
  'style.css',
  'src/main.js',
  'vendor/three.module.min.js',
  'assets/folios.bin',
  'assets/irradiance.gz',
  'src/motion.js',
  'src/contacts.js',
  'assets/drift.gz',
  'assets/wear.gz',
  'views/ink.html',
  'views/index.html'
]) {
  await access(join(out, required))
}

console.log('Published static site to', out)
