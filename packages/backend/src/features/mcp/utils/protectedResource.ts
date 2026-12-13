import { FastifyRequest } from 'fastify'
import { getAuthMetadata } from '../../../utils/authMetadata'

// Protected resource metadata of the MCP server (RFC 9728), pointing MCP
// clients to the OAuth2 provider of Nhost Auth.
// Rejects when the OAuth2 provider is disabled.
export async function getProtectedResourceMetadata(req: FastifyRequest) {
  const { issuer } = await getAuthMetadata()
  return {
    resource: `${getOrigin(req)}/mcp`,
    authorization_servers: [issuer],
    scopes_supported: ['openid', 'profile', 'email', 'offline_access'],
    bearer_methods_supported: ['header'],
    resource_name: 'Rolebase',
    resource_documentation: 'https://rolebase.io/en/developers/mcp',
  }
}

export function getResourceMetadataUrl(req: FastifyRequest) {
  return `${getOrigin(req)}/.well-known/oauth-protected-resource/mcp`
}

// Public origin of the backend, behind the proxy of Nhost
function getOrigin(req: FastifyRequest) {
  const proto =
    firstHeaderValue(req.headers['x-forwarded-proto']) || req.protocol
  const host = firstHeaderValue(req.headers['x-forwarded-host']) || req.host
  return `${proto}://${host}`
}

function firstHeaderValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.split(',')[0].trim()
}
