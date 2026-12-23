import {
  Alert,
  AlertDescription,
  AlertTitle,
  Box,
  Button,
} from '@chakra-ui/react'
import { Invoice } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ExportIcon } from 'src/icons'
import { formatPrice } from '../utils/formatPrice'

interface Props {
  invoice: Invoice
}

export default function OpenInvoiceAlert({ invoice }: Props) {
  const { t, i18n } = useTranslation()

  return (
    <Alert status="warning" flexWrap="wrap" gap={4}>
      <Box flex={1} minW="250px">
        <AlertTitle>{t('SubscriptionTabs.openInvoice.title')}</AlertTitle>
        <AlertDescription display="block">
          {t('SubscriptionTabs.openInvoice.desc', {
            amount: formatPrice(invoice.totalInCents, i18n.language),
          })}
        </AlertDescription>
      </Box>
      {invoice.hostedUrl && (
        <Button
          as="a"
          href={invoice.hostedUrl}
          target="_blank"
          rel="noopener noreferrer"
          colorScheme="orange"
          rightIcon={<ExportIcon size="1em" />}
        >
          {t('SubscriptionTabs.openInvoice.pay')}
        </Button>
      )}
    </Alert>
  )
}
