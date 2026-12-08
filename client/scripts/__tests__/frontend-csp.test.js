import { describe, expect, it } from 'vitest'
import { buildFrontendCsp, createFrontendCspPlugin } from '../frontend-csp.mjs'

const HTML = '<!doctype html><html><head><title>CampusCircle</title></head><body></body></html>'

describe('frontend CSP', () => {
  it('allows only the configured API origin for API calls and media', () => {
    const policy = buildFrontendCsp('https://api.campuscircle.example/api/v1')

    expect(policy).toContain("script-src 'self'")
    expect(policy).toContain("object-src 'none'")
    expect(policy).toContain("connect-src 'self' https://api.campuscircle.example")
    expect(policy).toContain("img-src 'self' data: blob: https://api.campuscircle.example")
    expect(policy).toContain("media-src 'self' blob: https://api.campuscircle.example")
    expect(policy).not.toContain('/api/v1')
  })

  it('does not add a remote source for a relative same-origin API URL', () => {
    const policy = buildFrontendCsp('/api/v1')
    expect(policy).toContain("connect-src 'self'")
    expect(policy).not.toContain('campuscircle.invalid')
  })

  it('adds the policy to production HTML and leaves development HTML unchanged', () => {
    const production = createFrontendCspPlugin({
      apiBaseUrl: 'https://api.campuscircle.example/api/v1',
    }).transformIndexHtml(HTML)
    const development = createFrontendCspPlugin({ enabled: false }).transformIndexHtml(HTML)

    const policyIndex = production.indexOf('http-equiv="Content-Security-Policy"')
    expect(policyIndex).toBeGreaterThan(-1)
    expect(policyIndex).toBeLessThan(production.indexOf('<title>'))
    expect(production).toContain("connect-src 'self' https://api.campuscircle.example")
    expect(development).toBe(HTML)
  })
})
