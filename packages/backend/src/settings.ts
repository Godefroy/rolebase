import * as dotenv from 'dotenv'
import path from 'path'

dotenv.config({
  // Load Nhost secrets in local development
  path: path.join(__dirname + '/../../../.secrets'),
  quiet: true,
})

export default {
  port: 8888,
  // Fallback matches the webapp dev server (see webapp vite.config.ts). Every
  // deployed environment sets WEBAPP_URL from the Nhost secrets.
  url: process.env.WEBAPP_URL || 'http://localhost:5175',
  backendUrl: process.env.BACKEND_URL || 'http://localhost:8888',

  // Opt-in, so a deployment that forgets to set NODE_ENV stays on the safe side
  // (no stack traces in API responses). The dev script sets it.
  isDev: process.env.NODE_ENV === 'development',

  defaultTimezone: 'Europe/Paris',

  forbiddenSlugs: [
    'admin',
    'signup',
    'signin',
    'login',
    'logout',
    'profile',
    'settings',
    'reset-password',
    'www',
    'backoffice',
    'orgs',
    'members',
    'threads',
    'meetings',
    'meetings-recurring',
    'subscription',
    'meetings',
    'tasks',
    'decisions',
    'logs',
    'import',
    'oauth2',
  ],

  nhost: {
    subdomain: process.env.NHOST_SUBDOMAIN || 'local',
    region: process.env.NHOST_REGION || '',
    adminSecret: process.env.NHOST_ADMIN_SECRET || 'nhost-admin-secret',
    // URL of Auth, ending with /v1. Defaults to the one of the subdomain.
    authUrl: process.env.NHOST_AUTH_URL || '',
  },

  jwtSecret:
    process.env.NHOST_JWT_SECRET ||
    (process.env.HASURA_GRAPHQL_JWT_SECRET
      ? `{"key":"${process.env.HASURA_GRAPHQL_JWT_SECRET}","type":"HS256"}`
      : ''),

  webhookSecret: process.env.NHOST_WEBHOOK_SECRET,

  // Bearer token of the Brevo transactional webhook (email bounces)
  brevoWebhookToken: process.env.BREVO_WEBHOOK_TOKEN,

  mail: {
    sender: {
      name: 'Rolebase.io',
      email: 'noreply@rolebase.io',
    },
    contact: 'contact@rolebase.io',
  },

  sentry: {
    dsn: 'https://20336fa427da0be7bc9da97586db14e4@sentry.lonestone.io/4',
    // Only deployed backends report errors, never local or self-hosted dev ones
    enabled:
      process.env.NODE_ENV !== 'development' &&
      !/^https?:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)(:|\/|$)/.test(
        process.env.BACKEND_URL || 'http://localhost'
      ),
  },

  security: {
    invitation_token: process.env.SECURITY_INVITATION_TOKEN || '',
  },

  stripe: {
    privateKey: process.env.STRIPE_PRIVATE_KEY || '',
    endpointSecret: process.env.STRIPE_ENDPOINT_SECRET || '',
    startupPlanPriceId: process.env.STRIPE_STARTUP_PLAN_PRICE_ID || '',
  },

  // Search with Algolia
  algolia: {
    appId: process.env.ALGOLIA_APP_ID || '',
    searchApiKey: process.env.ALGOLIA_SEARCH_API_KEY || '',
    adminApiKey: process.env.ALGOLIA_ADMIN_API_KEY || '',
    indexName: 'docs',
  },

  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
  },

  apps: {
    office365: {
      clientId: process.env.APPS_OFFICE365_CLIENT_ID || '',
      clientSecret: process.env.APPS_OFFICE365_CLIENT_SECRET || '',
    },
    googlecalendar: {
      clientId: process.env.APPS_GOOGLECALENDAR_CLIENT_ID || '',
      clientSecret: process.env.APPS_GOOGLECALENDAR_CLIENT_SECRET || '',
    },
  },
}
