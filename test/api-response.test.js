import assert from 'node:assert/strict'
import { readApiResponse } from '../src/lib/api.js'

const created = await readApiResponse(new Response(
  JSON.stringify({ user: { id: 12 } }),
  { status: 201, headers: { 'content-type': 'application/json' } },
))
assert.equal(created.user.id, 12, 'valid signup JSON is returned')

await assert.rejects(
  readApiResponse(new Response('', { status: 200 })),
  /empty response \(HTTP 200\)/,
  'an empty success response produces a useful error',
)

await assert.rejects(
  readApiResponse(new Response('<html>proxy failure</html>', {
    status: 502,
    headers: { 'content-type': 'text/html' },
  })),
  /non-JSON error response \(HTTP 502\)/,
  'HTML proxy errors are not exposed as JSON parser errors',
)

await assert.rejects(
  readApiResponse(new Response(JSON.stringify({
    error: 'An account with this email or phone number already exists',
  }), { status: 409 })),
  /email or phone number already exists/,
  'JSON duplicate errors remain clear to the user',
)

await assert.rejects(
  readApiResponse(new Response(JSON.stringify({
    error: 'Validation failed',
    details: { password: ['Add at least one number.'] },
  }), { status: 400 })),
  (error) => {
    assert.match(error.message, /Validation failed: Add at least one number/)
    assert.equal(error.status, 400)
    assert.deepEqual(error.details, { password: ['Add at least one number.'] })
    return true
  },
  'field validation details and status are available to the auth form',
)

console.log('API response checks passed: JSON, empty response, proxy error, and duplicate error')
