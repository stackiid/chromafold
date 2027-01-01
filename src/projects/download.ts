import { backup, type Work } from './portable'
export function save(blob: Blob, file: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function reason(e: unknown) {
  return e instanceof Error ? e.message : 'The operation failed. Please try again.'
}
export async function downloadWork(work: Work) {
  save(
    await backup(work),
    'chromafold-' + work.design.name.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase() + '.chromafold',
  )
}
