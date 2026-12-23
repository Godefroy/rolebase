import { Box, Card, CardBody, Heading, Text } from '@chakra-ui/react'
import { Invoice } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import InvoiceTable from './InvoiceTable'

interface Props {
  invoices: Invoice[]
}

export default function InvoicesSection({ invoices }: Props) {
  const { t } = useTranslation()

  return (
    <Box>
      <Heading as="h2" size="md" mb={4}>
        {t('SubscriptionTabs.invoiceTab.heading')}
      </Heading>
      <Card>
        {invoices.length > 0 ? (
          <InvoiceTable invoices={invoices} py={2} />
        ) : (
          <CardBody>
            <Text color="gray.500">
              {t('SubscriptionTabs.invoiceTab.noInvoice')}
            </Text>
          </CardBody>
        )}
      </Card>
    </Box>
  )
}
