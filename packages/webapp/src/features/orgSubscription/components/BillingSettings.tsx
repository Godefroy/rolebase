import {
  Box,
  Card,
  CardBody,
  Heading,
  StackDivider,
  VStack,
} from '@chakra-ui/react'
import { Subscription } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import BillingDetailsSettingItem from './BillingDetailsSettingItem'
import BillingEmailSettingItem from './BillingEmailSettingItem'
import PaymentMethodSettingItem from './PaymentMethodSettingItem'

interface Props {
  subscription: Subscription
}

export default function BillingSettings({ subscription }: Props) {
  const { t } = useTranslation()

  return (
    <Box>
      <Heading as="h2" size="md" mb={4}>
        {t('BillingPage.billingInfo')}
      </Heading>
      <Card>
        <CardBody py={1}>
          <VStack align="stretch" spacing={0} divider={<StackDivider />}>
            <PaymentMethodSettingItem />
            <BillingDetailsSettingItem
              billingDetails={subscription.billingDetails}
            />
            <BillingEmailSettingItem
              email={subscription.billingDetails?.email ?? ''}
            />
          </VStack>
        </CardBody>
      </Card>
    </Box>
  )
}
