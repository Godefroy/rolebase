import { Badge } from '@chakra-ui/react'
import { Invoice, InvoiceStatus } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  invoice: Invoice
}

const colors: Record<InvoiceStatus | 'processing', string> = {
  [InvoiceStatus.PAID]: 'green',
  [InvoiceStatus.OPEN]: 'orange',
  [InvoiceStatus.UNCOLLECTIBLE]: 'red',
  [InvoiceStatus.DRAFT]: 'gray',
  [InvoiceStatus.VOID]: 'gray',
  processing: 'blue',
}

export default function InvoiceStatusBadge({ invoice }: Props) {
  const { t } = useTranslation()
  const status = invoice.paymentProcessing ? 'processing' : invoice.status

  return (
    <Badge colorScheme={colors[status]}>
      {t(`SubscriptionTabs.invoiceTab.paymentStatus.${status}`)}
    </Badge>
  )
}
