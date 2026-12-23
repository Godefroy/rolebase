import FadeCard from '@/common/atoms/FadeCard'
import { Box, CardProps, Divider, Flex, Tag, Text } from '@chakra-ui/react'
import React, { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SubscriptionPlan } from '../plansTypes'
import SubscriptionFeatures from './SubscriptionFeatures'
import SubscriptionPlanIcon from './SubscriptionPlanIcon'

interface Props extends CardProps {
  plan: SubscriptionPlan
  isCurrent?: boolean
  footer: ReactElement
}

export default function SubscriptionPlanCard({
  plan: { title, desc, features, color, type },
  isCurrent,
  footer,
  ...cardProps
}: Props) {
  const { t } = useTranslation()

  return (
    <FadeCard
      w="100%"
      minH="350px"
      p="4"
      flexDir="column"
      justifyContent="space-between"
      colorScheme={color}
      {...cardProps}
    >
      <Box>
        <Flex flexDir="row" justifyContent="space-between">
          <Flex alignItems="center" gap="2" flexDir="row">
            <SubscriptionPlanIcon type={type} />
            <Text fontWeight={700} fontSize="18">
              {title}
            </Text>
          </Flex>
          {isCurrent && (
            <Tag
              borderRadius="full"
              size="lg"
              bg={`${color}.500`}
              color="white"
            >
              {t('SubscriptionPlans.currentPlan')}
            </Tag>
          )}
        </Flex>
        <Divider my="2" />
        <Text
          _dark={{
            color: 'gray.200',
          }}
          color="gray.400"
          fontWeight={600}
        >
          {desc}
        </Text>
        <SubscriptionFeatures features={features} />
      </Box>
      {footer}
    </FadeCard>
  )
}
