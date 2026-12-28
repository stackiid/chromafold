import { describe, expect, it } from 'vitest'
import { basePath } from './basePath'

describe('GitHub Pages paths', () => {
  it('defaults to the domain root', () => {
    expect(basePath()).toBe('/')
    expect(basePath('  ')).toBe('/')
    expect(basePath('/')).toBe('/')
  })

  it.each([
    ['chromafold', '/chromafold/'],
    ['/my-editor', '/my-editor/'],
    ['  user.name/site_01/  ', '/user.name/site_01/'],
    ['/Org/Repo/', '/Org/Repo/'],
  ])('normalizes %s', (input, expected) => {
    expect(basePath(input)).toBe(expected)
  })

  it.each(['//host', 'https://example.org', 'bad path', '/a//b', './', 'a/../b', 'a?b', 'a#b'])(
    'rejects ambiguous paths such as %s',
    (input) => {
      expect(() => basePath(input)).toThrow('VITE_BASE_PATH')
    },
  )
})
