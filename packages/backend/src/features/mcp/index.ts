import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { FastifyReply, FastifyRequest } from 'fastify'
import { registerRestRoutes } from '../../rest/registerRestRoutes'
import { Context, createContext } from '../../trpc/context'
import { authenticateApiKey } from '../../utils/authenticateApiKey'
import { createMcpServer } from './createMcpServer'
import { markMcpConnected } from './utils/markMcpConnected'
import {
  getProtectedResourceMetadata,
  getResourceMetadataUrl,
} from './utils/protectedResource'
import { verifyOAuthToken } from './utils/verifyOAuthToken'

// MCP server for AI assistants, over Streamable HTTP.
// Stateless: each request gets its own server, scoped to a user, like the
// GraphQL and tRPC APIs. The user is identified by:
// - an OAuth2 access token issued by Nhost Auth ("Authorization: Bearer"),
//   the default of Claude and other assistants
// - an API key, in the x-api-key header, in "Authorization: Bearer", or in
//   the URL (/mcp/<key>) for assistants that only connect without
//   authentication or with OAuth, like ChatGPT
// - an access token of the app
// Without any, the server answers 401 to start the OAuth2 flow, when the
// OAuth2 provider of Auth is enabled. Otherwise discovery works and tools
// answer with an error.

registerRestRoutes(async (app) => {
  // Protected resource metadata (RFC 9728): tells MCP clients where to get
  // an OAuth2 token. Clients look for it at the root or with the path of the
  // MCP endpoint.
  app.get('/.well-known/oauth-protected-resource/:path?', async (req, res) => {
    const metadata = await getProtectedResourceMetadata(req).catch(
      () => undefined
    )
    if (!metadata) {
      res.status(404).send({ error: 'OAuth is not available' })
      return
    }
    res.send(metadata)
  })

  app.post('/mcp', async (req, res) => {
    const ctx = await createContext({ req, res })
    const auth = ctx.userId
      ? { userId: ctx.userId }
      : await authenticateBearer(req)
    if (auth.userId) {
      // An app session is the webapp itself, not an AI assistant
      if (!ctx.userId) trackConnection(auth.userId)
      await handleMcpRequest(ctx, auth.userId)
      return
    }

    // Invalid API key: not 401 nor 403, that MCP clients take as a call for
    // OAuth and hide this message
    if (req.headers['x-api-key'] || auth.invalid === 'apiKey') {
      res.status(400).send(jsonRpcError('Missing or invalid API key'))
      return
    }

    // No or invalid OAuth token: start or renew the OAuth flow
    if (await sendOAuthChallenge(req, res, auth.invalid === 'token')) {
      return
    }
    await handleMcpRequest(ctx, undefined)
  })

  app.post<{ Params: { apiKey: string } }>('/mcp/:apiKey', async (req, res) => {
    const ctx = await createContext({ req, res })
    const userId = await authenticateApiKey(req.params.apiKey).catch(
      () => undefined
    )
    if (!userId) {
      res.status(400).send(jsonRpcError('Missing or invalid API key'))
      return
    }
    trackConnection(userId)
    await handleMcpRequest(ctx, userId)
  })

  // No SSE stream nor session to close in stateless mode
  app.route({
    method: ['GET', 'DELETE'],
    url: '/mcp/:apiKey?',
    handler: async (req, res) => {
      res.status(405).header('Allow', 'POST').send(jsonRpcError('Use POST'))
    },
  })
})

// Never delays nor fails the MCP request
function trackConnection(userId: string) {
  markMcpConnected(userId).catch(console.error)
}

async function handleMcpRequest(ctx: Context, userId: string | undefined) {
  const { req, res } = ctx
  const server = createMcpServer({ ...ctx, isAuthenticated: !!userId, userId })
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })

  // The transport writes the response itself: keep the headers already
  // set by Fastify hooks (CORS)
  res.hijack()
  for (const [name, value] of Object.entries(res.getHeaders())) {
    if (value !== undefined) res.raw.setHeader(name, value)
  }
  res.raw.on('close', () => {
    transport.close()
    server.close()
  })

  await server.connect(transport)
  await transport.handleRequest(req.raw, res.raw, req.body)
}

function jsonRpcError(message: string) {
  return { jsonrpc: '2.0', error: { code: -32000, message }, id: null }
}

interface BearerAuth {
  userId?: string
  // Kind of the bearer that was sent but is invalid
  invalid?: 'token' | 'apiKey'
}

// The context already handles an access token of the app: try the bearer as
// an OAuth2 access token (a JWT), else as an API key
async function authenticateBearer(req: FastifyRequest): Promise<BearerAuth> {
  const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if (!bearer) return {}
  if (isJwt(bearer)) {
    const userId = await verifyOAuthToken(bearer).catch(() => undefined)
    return userId ? { userId } : { invalid: 'token' }
  }
  const userId = await authenticateApiKey(bearer).catch(() => undefined)
  return userId ? { userId } : { invalid: 'apiKey' }
}

function isJwt(token: string) {
  return token.split('.').length === 3
}

// Answer 401 with the URL of the protected resource metadata, so that the
// client runs the OAuth flow. Returns false when the OAuth2 provider of Auth
// isn't available.
async function sendOAuthChallenge(
  req: FastifyRequest,
  res: FastifyReply,
  invalidToken: boolean
): Promise<boolean> {
  const metadata = await getProtectedResourceMetadata(req).catch(
    () => undefined
  )
  if (!metadata) return false
  const params = [
    `resource_metadata="${getResourceMetadataUrl(req)}"`,
    ...(invalidToken ? ['error="invalid_token"'] : []),
  ]
  res
    .status(401)
    .header('WWW-Authenticate', `Bearer ${params.join(', ')}`)
    .send(jsonRpcError(invalidToken ? 'Invalid token' : 'Unauthorized'))
  return true
}
