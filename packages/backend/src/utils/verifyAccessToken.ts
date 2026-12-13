import { createPublicKey, KeyObject } from 'crypto'
import jwt, { JwtHeader, JwtPayload } from 'jsonwebtoken'
import settings from '../settings'
import { getAuthUrl } from './authMetadata'

const rsaAlgorithms: jwt.Algorithm[] = ['RS256', 'RS384', 'RS512']

// Verify a JWT signed by Nhost Auth and return its payload: session access
// tokens of the app and, once the OAuth2 provider is on, OAuth2 tokens.
// Throws if the token is invalid or expired.
// RSA tokens are checked with the public keys of Auth (JWKS). HS256 tokens
// are only accepted while an HS256 secret is configured.
export async function verifyAccessToken(
  accessToken: string
): Promise<JwtPayload> {
  const decoded = jwt.decode(accessToken, { complete: true })
  if (!decoded) throw new Error('Invalid token')

  const payload =
    decoded.header.alg === 'HS256'
      ? jwt.verify(accessToken, getHsSecret(), { algorithms: ['HS256'] })
      : jwt.verify(accessToken, await getRsaKey(decoded.header), {
          algorithms: rsaAlgorithms,
        })

  if (typeof payload === 'string') {
    throw new Error('Invalid token payload')
  }
  return payload
}

function getHsSecret(): string {
  const jwtSecret = settings.jwtSecret ? JSON.parse(settings.jwtSecret) : null
  if (jwtSecret?.type !== 'HS256' || !jwtSecret.key) {
    throw new Error('No HS256 secret configured')
  }
  return jwtSecret.key
}

// Public keys of Auth by kid, fetched again when a token is signed with an
// unknown kid (key rotation), at most once a minute
let keys = new Map<string, KeyObject>()
let keysFetchedAt = 0
const keysRefetchDelay = 60_000

async function getRsaKey(header: JwtHeader): Promise<KeyObject> {
  if (!header.kid) throw new Error('Missing kid')
  let key = keys.get(header.kid)
  if (!key && Date.now() - keysFetchedAt > keysRefetchDelay) {
    keys = await fetchKeys()
    keysFetchedAt = Date.now()
    key = keys.get(header.kid)
  }
  if (!key) throw new Error('Unknown kid')
  return key
}

async function fetchKeys(): Promise<Map<string, KeyObject>> {
  const response = await fetch(`${getAuthUrl()}/.well-known/jwks.json`)
  if (!response.ok) {
    throw new Error(`Failed to fetch JWKS: ${response.status}`)
  }
  const { keys } = (await response.json()) as {
    keys: Array<{ kid?: string; kty: string }>
  }
  return new Map(
    keys
      .filter((jwk) => jwk.kid && jwk.kty === 'RSA')
      .map((jwk) => [jwk.kid!, createPublicKey({ key: jwk, format: 'jwk' })])
  )
}
