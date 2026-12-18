import * as Sentry from '@sentry/node'
import settings from '../settings'

Sentry.init({
  dsn: settings.sentry.dsn,
  enabled: settings.sentry.enabled,
  // Performance Monitoring (sampled to limit memory and CPU overhead)
  tracesSampleRate: 0.1,
  // Sentry 11 collects request bodies, cookies, IP addresses and queries by
  // default: keep the Sentry 10 defaults
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: {
      request: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      response: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    },
    httpBodies: [],
    urlQueryParams: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    graphQL: { document: false, variables: false },
  },
})

export function startErrorHandling(name: string) {
  return Sentry.startInactiveSpan({ name, op: 'http.server' })
}

export function captureError(error: Error, extra?: Record<string, unknown>) {
  Sentry.captureException(error, extra ? { extra } : undefined)
}
