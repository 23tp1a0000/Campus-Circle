import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadEnv } from 'vite'
import { buildFrontendCsp } from './frontend-csp.mjs'

const env = loadEnv('production', process.cwd(), '')
const html = readFileSync(resolve('dist/index.html'), 'utf8')
const match = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"\s*\/?\s*>/i)
assert.ok(match, 'Built client/dist/index.html must contain a CSP meta policy')

const policy = match[1]
const policyIndex = match.index
const firstScriptIndex = html.search(/<script\b/i)
assert.ok(firstScriptIndex === -1 || policyIndex < firstScriptIndex,
  'CSP meta must appear before scripts so it governs the whole SPA document')
const firstStylesheetIndex = html.search(/<link\b[^>]*rel="stylesheet"/i)
assert.ok(firstStylesheetIndex === -1 || policyIndex < firstStylesheetIndex,
  'CSP meta must appear before stylesheets so it governs the whole SPA document')
for (const directive of [
  "default-src 'self'",
  "script-src 'self'",
  "object-src 'none'",
  'connect-src',
  'img-src',
  'media-src',
  'base-uri',
  'form-action',
]) {
  assert.ok(policy.includes(directive), `Built CSP is missing ${directive}`)
}

const expectedPolicy = buildFrontendCsp(env.VITE_API_BASE_URL)
for (const source of expectedPolicy.match(/https?:\/\/[^\s;]+/g) || []) {
  assert.ok(policy.includes(source), `Built CSP is missing configured source ${source}`)
}

console.log('Built SPA CSP verified:', policy)
