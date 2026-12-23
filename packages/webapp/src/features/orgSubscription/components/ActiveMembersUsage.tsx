import ParticipantsGroup from '@/participants/components/ParticipantsGroup'
import { Box, Flex, Progress, Text } from '@chakra-ui/react'
import { getSubscriptionSeats } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useOrgContext } from '@/org/contexts/OrgContext'
import useActiveMembers from '../hooks/useActiveMembers'
import LabeledValue from './LabeledValue'

// Active members compared to the limit of the plan
export default function ActiveMembersUsage() {
  const { t } = useTranslation()
  const { subscription } = useOrgContext()
  const activeMembers = useActiveMembers()
  const count = activeMembers.length
  const limit = getSubscriptionSeats(subscription)
  const isLimited = limit !== Infinity
  const isFull = count >= limit

  return (
    <LabeledValue label={t('SubscriptionPlans.activeMembers')}>
      <Flex align="center" gap={3}>
        <Text fontSize="xl" fontWeight="semibold" whiteSpace="nowrap">
          {isLimited ? `${count} / ${limit}` : count}
        </Text>
        <ParticipantsGroup size="xs" max={5} participants={activeMembers} />
      </Flex>
      {isLimited && (
        <Box mt={2} maxW="sm">
          <Progress
            value={(count / limit) * 100}
            size="xs"
            borderRadius="full"
            colorScheme={isFull ? 'orange' : 'green'}
            aria-label={t('SubscriptionPlans.activeMembers')}
          />
          <Text fontSize="sm" color="gray.500" mt={2}>
            {isFull
              ? t('SubscriptionPlans.noSeatLeft')
              : t('SubscriptionPlans.seatsLeft', { count: limit - count })}
          </Text>
        </Box>
      )}
    </LabeledValue>
  )
}
