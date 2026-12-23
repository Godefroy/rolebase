import { Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import useFormatDate from '../hooks/useFormatDate'
import { formatPrice } from '../utils/formatPrice'
import LabeledValue from './LabeledValue'

export default function UpcomingInvoice() {
  const { t, i18n } = useTranslation()
  const formatDate = useFormatDate()
  const { subscription } = useSubscriptionContext()
  const invoice = subscription?.upcomingInvoice

  return (
    <LabeledValue label={t('SubscriptionPlans.upcomingInvoice')}>
      <Text fontSize="xl" fontWeight="semibold">
        {invoice
          ? formatPrice(invoice.totalInCents, i18n.language)
          : t('SubscriptionPlans.noUpcomingInvoice')}
      </Text>
      {invoice && (
        <Text fontSize="sm" color="gray.500">
          {t('SubscriptionPlans.chargedOn', {
            date: formatDate(invoice.nextPayment),
          })}
        </Text>
      )}
    </LabeledValue>
  )
}
