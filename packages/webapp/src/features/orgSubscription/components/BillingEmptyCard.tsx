import { usePathInOrg } from '@/org/hooks/usePathInOrg'
import { Box, Button, Card, CardBody, Flex, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router'
import useSubscriptionPlan from '../hooks/useSubscriptionPlan'
import SubscriptionPlanIcon from './SubscriptionPlanIcon'

// Nothing to pay on the free plan
export default function BillingEmptyCard() {
  const { t } = useTranslation()
  const plan = useSubscriptionPlan(null)
  const subscriptionPath = usePathInOrg('settings/subscription')

  return (
    <Card>
      <CardBody>
        <Flex align="center" gap={4} wrap="wrap">
          <SubscriptionPlanIcon plan={plan} boxSize={12} />
          <Box flex={1} minW="200px">
            <Text fontWeight="semibold">{t('BillingPage.freeTitle')}</Text>
            <Text color="gray.500">{t('BillingPage.freeDesc')}</Text>
          </Box>
          <Button as={RouterLink} to={subscriptionPath} colorScheme="blue">
            {t('BillingPage.seePlans')}
          </Button>
        </Flex>
      </CardBody>
    </Card>
  )
}
