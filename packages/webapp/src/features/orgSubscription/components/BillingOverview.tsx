import { usePathInOrg } from '@/org/hooks/usePathInOrg'
import {
  Button,
  Card,
  CardBody,
  Flex,
  HStack,
  Link,
  SimpleGrid,
  Text,
} from '@chakra-ui/react'
import { Subscription } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router'
import useFormatDate from '../hooks/useFormatDate'
import useSubscriptionPlan from '../hooks/useSubscriptionPlan'
import LabeledValue from './LabeledValue'
import SubscriptionPlanIcon from './SubscriptionPlanIcon'
import SubscriptionStatusBadge from './SubscriptionStatusBadge'
import UpcomingInvoice from './UpcomingInvoice'

interface Props {
  subscription: Subscription
}

// Current plan and next payment
export default function BillingOverview({ subscription }: Props) {
  const { t } = useTranslation()
  const formatDate = useFormatDate()
  const plan = useSubscriptionPlan(subscription.type)
  const subscriptionPath = usePathInOrg('settings/subscription')

  return (
    <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={5}>
      <Card>
        <CardBody>
          <Flex align="center" gap={4} wrap="wrap">
            <SubscriptionPlanIcon plan={plan} boxSize={12} />
            <LabeledValue
              label={t('SubscriptionPlans.currentPlan')}
              flex={1}
              minW="150px"
            >
              <HStack spacing={3}>
                <Text fontSize="xl" fontWeight="semibold">
                  {plan.title}
                </Text>
                <SubscriptionStatusBadge />
              </HStack>
              {subscription.expiresAt && (
                <Text fontSize="sm" color="gray.500">
                  {t('SubscriptionPlans.activeUntil', {
                    date: formatDate(subscription.expiresAt),
                  })}
                </Text>
              )}
            </LabeledValue>
            <Button
              as={RouterLink}
              to={subscriptionPath}
              variant="outline"
              size="sm"
            >
              {t('SubscriptionPlans.changePlan')}
            </Button>
          </Flex>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <UpcomingInvoice />
          <Text mt={3} fontSize="sm" color="gray.500">
            {t('BillingPage.proration')}{' '}
            <Link as={RouterLink} to={subscriptionPath} color="blue.500">
              {t('BillingPage.learnMore')}
            </Link>
          </Text>
        </CardBody>
      </Card>
    </SimpleGrid>
  )
}
