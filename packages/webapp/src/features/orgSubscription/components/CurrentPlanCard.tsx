import { usePathInOrg } from '@/org/hooks/usePathInOrg'
import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router'
import { BillingIcon, MembersIcon } from 'src/icons'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import useSubscriptionPlan from '../hooks/useSubscriptionPlan'
import ActiveMembersUsage from './ActiveMembersUsage'
import CancelSubscriptionButton from './CancelSubscriptionButton'
import LabeledValue from './LabeledValue'
import PaymentMethodLabel from './PaymentMethodLabel'
import SubscriptionPlanIcon from './SubscriptionPlanIcon'
import SubscriptionStatusBadge from './SubscriptionStatusBadge'
import UpcomingInvoice from './UpcomingInvoice'

export default function CurrentPlanCard() {
  const { t } = useTranslation()
  const { subscription } = useSubscriptionContext()
  const plan = useSubscriptionPlan(subscription?.type ?? null)
  const billingPath = usePathInOrg('settings/billing')
  const membersPath = usePathInOrg('settings/members')

  return (
    <Card>
      <CardHeader>
        <Flex align="center" gap={4} wrap="wrap">
          <SubscriptionPlanIcon plan={plan} boxSize={12} />
          <Box flex={1} minW="150px">
            <Text fontSize="sm" color="gray.500">
              {t('SubscriptionPlans.currentPlan')}
            </Text>
            <HStack spacing={3}>
              <Heading as="h2" size="md">
                {plan.title}
              </Heading>
              {subscription && <SubscriptionStatusBadge />}
            </HStack>
          </Box>
          {subscription && !subscription.expiresAt && (
            <CancelSubscriptionButton
              size="sm"
              order={{ base: 1, md: 0 }}
              variant="ghost"
              colorScheme="red"
            >
              {t('SubscriptionPlans.cancelSubscription')}
            </CancelSubscriptionButton>
          )}
          <Button
            as={RouterLink}
            to={subscription ? billingPath : membersPath}
            variant="outline"
            size="sm"
            leftIcon={
              subscription ? (
                <BillingIcon size={16} />
              ) : (
                <MembersIcon size={16} />
              )
            }
          >
            {subscription
              ? t('SubscriptionPlans.manageBilling')
              : t('SubscriptionPlans.manageMembers')}
          </Button>
        </Flex>
      </CardHeader>

      <CardBody pt={0}>
        <SimpleGrid columns={{ base: 1, lg: subscription ? 3 : 1 }} spacing={6}>
          <ActiveMembersUsage />
          {subscription && (
            <>
              <UpcomingInvoice />
              <LabeledValue
                label={t('SubscriptionTabs.accountTab.paymentMethod')}
              >
                <PaymentMethodLabel />
              </LabeledValue>
            </>
          )}
        </SimpleGrid>
      </CardBody>
    </Card>
  )
}
