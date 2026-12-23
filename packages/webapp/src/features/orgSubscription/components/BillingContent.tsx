import { VStack } from '@chakra-ui/react'
import React from 'react'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import { usePaymentMethodReturn } from '../hooks/usePaymentMethodReturn'
import BillingEmptyCard from './BillingEmptyCard'
import BillingOverview from './BillingOverview'
import BillingSettings from './BillingSettings'
import InvoicesSection from './InvoicesSection'
import OpenInvoiceAlert from './OpenInvoiceAlert'

export default function BillingContent() {
  const { subscription, invoices, openInvoice } = useSubscriptionContext()
  usePaymentMethodReturn()

  return (
    <VStack align="stretch" spacing={10}>
      {openInvoice && <OpenInvoiceAlert invoice={openInvoice} />}

      {subscription ? (
        <>
          <BillingOverview subscription={subscription} />
          <BillingSettings subscription={subscription} />
        </>
      ) : (
        <BillingEmptyCard />
      )}

      {(subscription || invoices.length > 0) && (
        <InvoicesSection invoices={invoices} />
      )}
    </VStack>
  )
}
