import { cp, mkdir, readdir, writeFile } from 'node:fs/promises'
import { publicGameUrl } from '../adventure-sharing.js'

const source = new URL('../', import.meta.url)
const output = new URL('./www/', import.meta.url)
const publicUrl = process.env.THAICIV_PUBLIC_URL || publicGameUrl
const metaAppId = process.env.THAICIV_META_APP_ID || ''
if (new URL(publicUrl).protocol !== 'https:') {
  throw new Error('Set THAICIV_PUBLIC_URL to the public HTTPS game URL.')
}
if (metaAppId && !/^\d+$/.test(metaAppId)) throw new Error('THAICIV_META_APP_ID must be numeric.')
await mkdir(output, { recursive:true })
const files = await readdir(source)
const assets = ['assets', 'data', 'vendor', 'index.html', 'credits.html', ...files.filter(name => /\.(js|css)$/.test(name))]
await Promise.all(assets.map(name => cp(new URL(name, source), new URL(name, output), { recursive:true })))
await writeFile(new URL('adventure-config.json', output), JSON.stringify({ publicUrl, metaAppId }))
