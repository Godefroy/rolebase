import { Badge } from '@chakra-ui/react'
import { Subscription_Payment_Status_Enum } from '@gql'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'

export default function SubscriptionStatusBadge() {
  const { t } = useTranslation()
  const { subscription } = useSubscriptionContext()

  if (subscription?.status === Subscription_Payment_Status_Enum.PastDue) {
    return <Badge colorScheme="orange">{t('SubscriptionPlans.pastDue')}</Badge>
  }
  if (subscription?.expiresAt) {
    return <Badge colorScheme="orange">{t('SubscriptionPlans.ending')}</Badge>
  }
  return <Badge colorScheme="green">{t('SubscriptionPlans.active')}</Badge>
}
