import jwt from 'jsonwebtoken'
import { getAuthMetadata } from '../../../utils/authMetadata'
import { verifyAccessToken } from '../../../utils/verifyAccessToken'

// Verify an OAuth2 access token issued by the OAuth2 provider of Nhost Auth
// to an MCP client, and return the id of its user. Throws if invalid.
// Session tokens and ID tokens are signed with the same keys: an access token
// is told apart by its typ (RFC 9068).
// Its audience is the client (or the project audience): it isn't bound to
// this server, but Auth only issues tokens for Rolebase.
export async function verifyOAuthToken(token: string): Promise<string> {
  const payload = await verifyAccessToken(token)
  const typ = jwt.decode(token, { complete: true })?.header.typ
  if (!/^(application\/)?at\+jwt$/i.test(typ ?? '')) {
    throw new Error('Not an OAuth2 access token')
  }
  const { issuer } = await getAuthMetadata()
  if (payload.iss !== issuer) {
    throw new Error('Invalid issuer')
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Missing subject')
  }
  return payload.sub
}
