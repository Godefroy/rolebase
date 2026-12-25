import i18n from '@rolebase/emails/i18n'
import { EmailAddress } from '@rolebase/emails/helpers/sendEmail'
import sendNotificationEmail from '@rolebase/emails/helpers/sendNotificationEmail'
import sendMemberActivityEmail from '@rolebase/emails/helpers/sendMemberActivityEmail'
import emailSettings from '@rolebase/emails/settings'
import { getOrgPath } from '@rolebase/shared/helpers/getOrgPath'
import { UserMetadata } from '@rolebase/shared/model/user'
import { gql } from '../../gql'
import settings from '../../settings'
import { webhookProcedure } from '../../trpc/webhookProcedure'
import { adminRequest } from '../../utils/adminRequest'
import { getUserColleagueOrgs } from '../member/utils/getUserColleagueOrgs'
import { updateUserMetadata } from '../user/utils/updateUserMetadata'

const hour = 60 * 60 * 1000

// Onboarding reminders, one email each, sent once per user:
// - noOrg: signed in (code validated) 1 to 48 hours ago, still no organization.
//   When colleagues already have an org, it offers to join it instead
// - noSetup: organization created 1 to 48 hours ago, setup left unfinished
// - noInvite: organization set up 24 to 72 hours ago, nobody invited yet.
//   An offer of help from the founder, who gets the replies
// - access request: a request to join colleagues' org still pending after 48
//   hours, sent again to the org's admins. The 1-hour window of this hourly
//   cron sends it once
// - access request pending: still pending after 96 hours, the requester is
//   offered to create their own organization, unless they have joined one
// The windows only catch recent signups, so older users never receive them.
export default webhookProcedure.mutation(async () => {
  const now = Date.now()
  const at = (hoursAgo: number) => new Date(now - hoursAgo * hour).toISOString()

  const { users } = await adminRequest(GET_USERS_WITHOUT_ORG, {
    from: at(48),
    to: at(1),
  })
  for (const user of users) {
    const metadata: UserMetadata = user.metadata || {}
    if (!user.email || metadata.onboardingReminders?.noOrg) continue

    // The onboarding offers to request access to the colleagues' orgs
    const {
      orgs: [colleagueOrg],
    } = await getUserColleagueOrgs(user.id, { limit: 1 })
    await sendReminder({
      type: 'noOrg',
      texts: colleagueOrg ? 'noOrgColleagues' : undefined,
      email: user.email,
      lang: user.locale,
      replace: { name: user.displayName, org: colleagueOrg?.name ?? '' },
      ctaUrl: `${settings.url}/`,
    })
    await markSent(user.id, metadata, 'noOrg')
  }

  const { org: unsetOrgs } = await adminRequest(GET_ORGS_WITHOUT_SETUP, {
    from: at(48),
    to: at(1),
  })
  for (const org of unsetOrgs) {
    const user = org.members[0]?.user
    if (!user?.email) continue
    const metadata: UserMetadata = user.metadata || {}
    if (metadata.onboardingReminders?.noSetup) continue

    await sendReminder({
      type: 'noSetup',
      email: user.email,
      lang: user.locale,
      replace: { name: user.displayName, org: org.name },
      // The setup modal opens by itself in an org that isn't set up
      ctaUrl: `${settings.url}${getOrgPath(org)}/`,
    })
    await markSent(user.id, metadata, 'noSetup')
  }

  const { org: orgs } = await adminRequest(GET_ORGS_WITHOUT_INVITE, {
    from: at(72),
    to: at(24),
  })
  for (const org of orgs) {
    const user = org.members[0]?.user
    if (!user?.email) continue
    const metadata: UserMetadata = user.metadata || {}
    if (metadata.onboardingReminders?.noInvite) continue

    // Name the members typed at the setup who still can't see the org chart
    const withoutAccess = org.members_aggregate.aggregate?.count ?? 0
    await sendReminder({
      type: 'noInvite',
      email: user.email,
      lang: user.locale,
      replace: { name: user.displayName, org: org.name },
      count: withoutAccess,
      paragraphs: [
        'paragraph1',
        withoutAccess ? 'paragraph2Members' : 'paragraph2',
      ],
      ctaUrl: `${settings.url}${getOrgPath(org)}/`,
      replyTo: {
        Name: emailSettings.founder.name,
        Email: emailSettings.founder.email,
      },
    })
    await markSent(user.id, metadata, 'noInvite')
  }

  const { org_access_request: requests } = await adminRequest(
    GET_PENDING_ACCESS_REQUESTS,
    { from: at(49), to: at(48) }
  )
  for (const request of requests) {
    const { user, org } = request
    for (const admin of org.members) {
      if (!admin.user?.email) continue
      try {
        await sendMemberActivityEmail({
          recipients: [{ Email: admin.user.email, Name: admin.name }],
          type: 'OrgAccessRequestReminder',
          lang: admin.user.locale,
          replace: {
            member: user.displayName,
            email: user.email ?? '',
            org: org.name,
          },
          picture: user.avatarUrl || '',
          ctaUrl: `${settings.url}/orgs/${org.id}/members`,
        })
      } catch (error) {
        console.error('Error sending access request reminder', error)
      }
    }
  }

  const { org_access_request: pendingRequests } = await adminRequest(
    GET_PENDING_ACCESS_REQUESTS_OF_USERS_WITHOUT_ORG,
    { from: at(97), to: at(96) }
  )
  for (const { user, org } of pendingRequests) {
    if (!user.email) continue
    await sendReminder({
      type: 'accessRequestPending',
      email: user.email,
      lang: user.locale,
      replace: { name: user.displayName, org: org.name },
      paragraphs: ['paragraph1', 'paragraph2'],
      ctaUrl: `${settings.url}/`,
    })
  }
})

type ReminderType = 'noOrg' | 'noSetup' | 'noInvite'

interface ReminderParams {
  type: ReminderType | 'accessRequestPending'
  // Key of the texts, when they differ from the type
  texts?: string
  email: string
  lang: string
  replace: Record<string, string>
  // Plural form of the texts that have one
  count?: number
  paragraphs?: string[]
  ctaUrl: string
  replyTo?: EmailAddress
}

async function sendReminder({
  type,
  texts = type,
  email,
  lang,
  replace,
  count,
  paragraphs: paragraphKeys = ['paragraph1', 'paragraph2', 'paragraph3'],
  ctaUrl,
  replyTo,
}: ReminderParams) {
  const t = (key: string) =>
    i18n.t(`emails:OnboardingReminder.${texts}.${key}`, {
      lng: lang,
      replace,
      count,
    })
  const paragraphs = paragraphKeys
    .map((key) => t(key))
    // Missing keys come back as the key path itself
    .filter((text) => !text.includes('OnboardingReminder.'))

  try {
    await sendNotificationEmail({
      recipients: [{ Email: email, Name: replace.name }],
      subject: t('subject'),
      title: t('title'),
      paragraphs,
      ctaUrl,
      ctaLabel: t('cta'),
      replyTo,
    })
  } catch (error) {
    console.error(`Error sending ${type} onboarding reminder`, error)
  }
}

// Marked even when sending failed, so a broken address is not retried hourly
async function markSent(
  userId: string,
  metadata: UserMetadata,
  type: ReminderType
) {
  await updateUserMetadata(userId, {
    ...metadata,
    onboardingReminders: {
      ...metadata.onboardingReminders,
      [type]: new Date().toISOString(),
    },
  })
}

const GET_USERS_WITHOUT_ORG = gql(`
  query getUsersWithoutOrg($from: timestamptz!, $to: timestamptz!) {
    users(
      where: {
        createdAt: { _gte: $from, _lte: $to }
        disabled: { _eq: false }
        emailVerified: { _eq: true }
        _not: { members: {} }
      }
    ) {
      id
      email
      displayName
      locale
      metadata
    }
  }
`)

const GET_ORGS_WITHOUT_SETUP = gql(`
  query getOrgsWithoutSetup($from: timestamptz!, $to: timestamptz!) {
    org(
      where: {
        createdAt: { _gte: $from, _lte: $to }
        archivedAt: { _is_null: true }
        onboardingTodo: { _is_null: true }
        _not: { roles: { base: { _eq: true } } }
      }
    ) {
      id
      name
      slug
      members(
        where: { role: { _eq: Owner }, userId: { _is_null: false } }
        limit: 1
      ) {
        user {
          id
          email
          displayName
          locale
          metadata
        }
      }
    }
  }
`)

const GET_ORGS_WITHOUT_INVITE = gql(`
  query getOrgsWithoutInvite($from: timestamptz!, $to: timestamptz!) {
    org(
      where: {
        createdAt: { _gte: $from, _lte: $to }
        archivedAt: { _is_null: true }
        onboardingTodo: { _is_null: true }
        roles: { base: { _eq: true } }
        _not: { members: { inviteDate: { _is_null: false } } }
      }
    ) {
      id
      name
      slug
      members_aggregate(
        where: {
          userId: { _is_null: true }
          inviteEmail: { _is_null: true }
          archivedAt: { _is_null: true }
        }
      ) {
        aggregate {
          count
        }
      }
      members(
        where: { role: { _eq: Owner }, userId: { _is_null: false } }
        limit: 1
      ) {
        user {
          id
          email
          displayName
          locale
          metadata
        }
      }
    }
  }
`)

const GET_PENDING_ACCESS_REQUESTS = gql(`
  query getPendingAccessRequestsToRemind(
    $from: timestamptz!
    $to: timestamptz!
  ) {
    org_access_request(
      where: {
        createdAt: { _gte: $from, _lt: $to }
        status: { _eq: "Pending" }
        org: { archivedAt: { _is_null: true } }
      }
    ) {
      user {
        displayName
        email
        avatarUrl
      }
      org {
        id
        name
        members(
          where: {
            archivedAt: { _is_null: true }
            role: { _in: [Owner, Admin] }
            userId: { _is_null: false }
          }
        ) {
          name
          user {
            email
            locale
          }
        }
      }
    }
  }
`)

const GET_PENDING_ACCESS_REQUESTS_OF_USERS_WITHOUT_ORG = gql(`
  query getPendingAccessRequestsOfUsersWithoutOrg(
    $from: timestamptz!
    $to: timestamptz!
  ) {
    org_access_request(
      where: {
        createdAt: { _gte: $from, _lt: $to }
        status: { _eq: "Pending" }
        org: { archivedAt: { _is_null: true } }
        user: { disabled: { _eq: false }, _not: { members: {} } }
      }
    ) {
      user {
        email
        displayName
        locale
      }
      org {
        name
      }
    }
  }
`)
