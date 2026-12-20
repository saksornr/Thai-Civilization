// Hosted and native builds load from the module root. The optional single-file
// edition supplies the very same resources as local object URLs, including in workers.
const files = globalThis.__thaiCivFiles
export const portable = Boolean(files)

export function gameFile(path) {
  if (!files) return new URL(path, import.meta.url).href
  if (!Object.hasOwn(files, path)) throw new Error('Missing packaged file ' + path)
  return files[path]
}
