import { UserMetadata } from '@rolebase/shared/model/user'
import { gql } from '../../../gql'
import { adminRequest } from '../../../utils/adminRequest'
import { updateUserMetadata } from '../../user/utils/updateUserMetadata'

// Users already marked since the server started, to skip the database on
// every MCP request
const markedUserIds = new Set<string>()

// Stores the first connection of an AI assistant (OAuth token or API key),
// which checks the matching line of the onboarding todo
export async function markMcpConnected(userId: string) {
  if (markedUserIds.has(userId)) return
  const { user } = await adminRequest(GET_USER_METADATA, { userId })
  const metadata: UserMetadata = user?.metadata || {}
  if (!metadata.mcpConnectedAt) {
    await updateUserMetadata(userId, {
      ...metadata,
      mcpConnectedAt: new Date().toISOString(),
    })
  }
  markedUserIds.add(userId)
}

const GET_USER_METADATA = gql(`
  query getUserMetadataForMcp($userId: uuid!) {
    user(id: $userId) {
      metadata
    }
  }
`)
