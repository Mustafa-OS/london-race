import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname } from 'node:path'
import assert from 'node:assert/strict'

const files = {
  '/': 'checks/graphics/index.html',
  '/scene.js': 'checks/graphics/scene.js',
  '/HDRLoader.js': 'node_modules/three/examples/jsm/loaders/HDRLoader.js',
  '/sky.hdr': 'assets/kloppenheim_06_puresky/kloppenheim_06_puresky_4k.hdr'
}
for (const module of ['core', 'nodes', 'webgpu']) {
  files['/three.' + module + '.js'] = 'node_modules/three/build/three.' + module + '.js'
}
for (const kind of ['diff', 'nor_gl', 'rough']) {
  files['/' + kind + '.jpg'] = 'assets/asphalt_02/asphalt_02_' + kind + '_2k.jpg'
}
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' }
const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  if (request.method !== 'GET' || !Object.hasOwn(files, path)) {
    response.writeHead(404).end()
    return
  }
  try {
    const file = files[path]
    const data = await readFile(file)
    response.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'"
    })
    response.end(data)
  } catch (error) {
    console.error(error)
    response.writeHead(500).end()
  }
})

async function capture(browser, run) {
  const page = await browser.contexts()[0].newPage()
  const errors = []
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
    if (message.type() === 'warning') console.warn(message.text().slice(0, 240))
  })
  page.on('pageerror', error => errors.push(error.stack))
  page.on('requestfailed', request => errors.push(request.url() + ' ' + request.failure().errorText))
  try {
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setDeviceMetricsOverride', {
      width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false
    })
    const url = 'http://127.0.0.1:' + server.address().port + '/?run=' + run
    await page.goto(url)
    await page.waitForFunction(() => window.result, null, { timeout: 20000 })
    const result = await page.evaluate(() => window.result)
    const system = await browser.newBrowserCDPSession()
    const { gpu } = await system.send('SystemInfo.getInfo')
    await system.detach()
    const adapter = gpu.devices[0]
    const details = { run, chrome: browser.version(), ...result, adapter: adapter.deviceString,
      driver: adapter.driverVersion, webgpu: gpu.featureStatus.webgpu }
    console.log(details)
    assert.equal(result.backend, 'WebGPU')
    assert.equal(result.isFallbackAdapter, false)
    assert.ok(result.vendor && result.vendor !== 'unknown')
    assert.doesNotMatch(JSON.stringify(details), /swiftshader|llvmpipe|basic render|software|lavapipe|warp\b/i)
    assert.match(adapter.deviceString, /NVIDIA GeForce RTX 5060 Ti/i)
    assert.equal(result.vendor.toLowerCase(), 'nvidia')
    const base = 'checks/out/webgpu-' + run
    const png = await page.screenshot({ path: base + '.png', scale: 'css' })
    assert.equal(png.readUInt32BE(16), 1920)
    assert.equal(png.readUInt32BE(20), 1080)
    assert.deepEqual(errors, [])
    await writeFile(base + '.json', JSON.stringify(details, null, 2))
    console.log(base + '.png 1920x1080')
  } finally {
    if (errors.length) console.error(errors)
    await page.close()
  }
}

await mkdir('checks/out', { recursive: true })
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 6000 })
  try {
    await capture(browser, 1)
    await capture(browser, 2)
  } finally {
    // A connected Playwright browser disconnects its CDP transport here.
    await browser.close()
  }
} finally {
  server.close()
  server.closeAllConnections()
}
