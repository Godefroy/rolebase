import { generateKeyPairSync } from 'crypto'
import jwt from 'jsonwebtoken'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { verifyOAuthToken } from './verifyOAuthToken'

const authUrl = 'https://auth.example.com/v1'
const kid = 'test-key'
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
})
const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey

vi.mock('../../../settings', () => ({
  default: { nhost: { authUrl: 'https://auth.example.com/v1' }, jwtSecret: '' },
}))

beforeAll(() => {
  vi.stubGlobal('fetch', async (url: string) => {
    if (url === `${authUrl}/.well-known/openid-configuration`) {
      return Response.json({ issuer: authUrl })
    }
    if (url === `${authUrl}/.well-known/jwks.json`) {
      const jwk = publicKey.export({ format: 'jwk' })
      return Response.json({ keys: [{ ...jwk, kid, alg: 'RS256' }] })
    }
    return new Response(null, { status: 404 })
  })
})

function sign(payload: object, key = privateKey, typ = 'at+jwt') {
  return jwt.sign(payload, key, {
    algorithm: 'RS256',
    expiresIn: 900,
    header: { alg: 'RS256', typ, kid },
  })
}

const accessToken = {
  iss: authUrl,
  sub: 'user-1',
  client_id: 'https://claude.ai/oauth/mcp-oauth-client-metadata',
  scope: 'openid offline_access',
}

describe('verifyOAuthToken', () => {
  it('returns the user of an OAuth2 access token', async () => {
    await expect(verifyOAuthToken(sign(accessToken))).resolves.toBe('user-1')
  })

  it('rejects a token signed with another key', async () => {
    await expect(
      verifyOAuthToken(sign(accessToken, otherKey))
    ).rejects.toThrow()
  })

  it('rejects a token of another issuer', async () => {
    await expect(
      verifyOAuthToken(sign({ ...accessToken, iss: 'https://evil.com' }))
    ).rejects.toThrow('Invalid issuer')
  })

  it('rejects a session token or an ID token', async () => {
    for (const typ of ['nhost-session+jwt', 'JWT']) {
      await expect(
        verifyOAuthToken(sign(accessToken, privateKey, typ))
      ).rejects.toThrow('Not an OAuth2 access token')
    }
  })

  it('rejects an expired token', async () => {
    const token = jwt.sign(
      { ...accessToken, exp: Math.floor(Date.now() / 1000) - 10 },
      privateKey,
      { algorithm: 'RS256', header: { alg: 'RS256', typ: 'at+jwt', kid } }
    )
    await expect(verifyOAuthToken(token)).rejects.toThrow('jwt expired')
  })

  it('rejects an HS256 token when no secret is configured', async () => {
    const token = jwt.sign(accessToken, 'secret', { algorithm: 'HS256' })
    await expect(verifyOAuthToken(token)).rejects.toThrow()
  })
})
