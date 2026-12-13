import settings from '../settings'
import { nhost } from './nhost'

// URL of Nhost Auth, ending with /v1
export function getAuthUrl(): string {
  return settings.nhost.authUrl || nhost.auth.baseURL
}

export interface AuthMetadata {
  issuer: string
}

// OpenID configuration of the OAuth2 provider of Nhost Auth, fetched once.
// Gives the issuer of its OAuth2 tokens. Rejects when the provider is
// disabled, then tries again after a while.
let metadataPromise: Promise<AuthMetadata> | undefined
const retryDelay = 5 * 60_000

export function getAuthMetadata(): Promise<AuthMetadata> {
  if (!metadataPromise) {
    metadataPromise = fetchAuthMetadata()
    metadataPromise.catch(() => {
      setTimeout(() => (metadataPromise = undefined), retryDelay).unref()
    })
  }
  return metadataPromise
}

async function fetchAuthMetadata(): Promise<AuthMetadata> {
  const response = await fetch(
    `${getAuthUrl()}/.well-known/openid-configuration`
  )
  if (!response.ok) {
    throw new Error(`Failed to fetch Auth metadata: ${response.status}`)
  }
  return (await response.json()) as AuthMetadata
}
