import { Alert, AlertDescription, AlertTitle, Box } from '@chakra-ui/react'
import { SubscriptionLimits } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import useActiveMembers from '../hooks/useActiveMembers'
import useFormatDate from '../hooks/useFormatDate'
import useSubscriptionPlan from '../hooks/useSubscriptionPlan'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import ResumeSubscriptionButton from './ResumeSubscriptionButton'

// What a scheduled cancellation will change, and how to go back
export default function SubscriptionEndingAlert() {
  const { t } = useTranslation()
  const formatDate = useFormatDate()
  const { subscription } = useSubscriptionContext()
  const plan = useSubscriptionPlan(subscription?.type ?? null)
  const membersOverLimit = useActiveMembers().length - SubscriptionLimits.free

  if (!subscription?.expiresAt) return null

  return (
    <Alert status="warning" flexWrap="wrap" gap={4}>
      <Box flex={1} minW="250px">
        <AlertTitle>
          {t('SubscriptionPlans.endingTitle', {
            plan: plan.title,
            date: formatDate(subscription.expiresAt),
          })}
        </AlertTitle>
        <AlertDescription display="block">
          {t('SubscriptionPlans.endingDesc')}{' '}
          {membersOverLimit > 0 &&
            t('SubscriptionPlans.membersLosingAccess', {
              count: membersOverLimit,
            })}
        </AlertDescription>
      </Box>
      <ResumeSubscriptionButton />
    </Alert>
  )
}
