import { Box, Heading, Link, SimpleGrid, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import useSubscriptionPlans from '../hooks/useSubscriptionPlans'
import PlanCard from './PlanCard'

// All plans, always in the same order
export default function PlansSection() {
  const { t, i18n } = useTranslation()
  const { subscription } = useSubscriptionContext()
  const plans = useSubscriptionPlans()

  return (
    <Box>
      <Heading as="h2" size="md">
        {subscription
          ? t('SubscriptionPlans.changePlan')
          : t('SubscriptionPlans.choosePlan')}
      </Heading>
      <Text mt={1} mb={6} color="gray.500">
        {t('SubscriptionPlans.plansDesc')}
      </Text>

      <SimpleGrid
        templateColumns="repeat(auto-fit, minmax(230px, 1fr))"
        columnGap={5}
      >
        {plans.map((plan) => (
          <PlanCard key={plan.title} plan={plan} />
        ))}
      </SimpleGrid>

      <Text color="gray.500">
        {t('SubscriptionPlans.nonprofit')}{' '}
        <Link
          href={`/${i18n.language}/contact`}
          isExternal
          color="blue.500"
          whiteSpace="nowrap"
        >
          {t('SubscriptionPlans.nonprofitLink')}
        </Link>
      </Text>
    </Box>
  )
}
