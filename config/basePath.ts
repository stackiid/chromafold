/** Resolve a Pages repository path. Keep assets on the same origin as the app. */
export function basePath(input?: string): string {
  const path = input?.trim()
  if (!path || path === '/') return '/'

  const segments = path.replace(/^\//, '').replace(/\/$/, '').split('/')
  if (segments.some((part) => !/^[\w.-]+$/.test(part) || part === '.' || part === '..')) {
    throw new Error('Use a repository path such as /chromafold/ or / for VITE_BASE_PATH.')
  }
  return '/' + segments.join('/') + '/'
}
