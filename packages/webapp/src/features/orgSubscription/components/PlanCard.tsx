import {
  Badge,
  Card,
  CardBody,
  Divider,
  Flex,
  Heading,
  Icon,
  List,
  ListItem,
  Text,
} from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon } from 'src/icons'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import useActiveMembers from '../hooks/useActiveMembers'
import { startupSeatPriceInCents } from '../hooks/useSubscriptionPlans'
import { SubscriptionPlan } from '../plansTypes'
import { formatPrice } from '../utils/formatPrice'
import PlanAction from './PlanAction'
import SubscriptionPlanIcon from './SubscriptionPlanIcon'

interface Props {
  plan: SubscriptionPlan
}

// One row per part of the card, shared by all cards to align them:
// header, description, price, unit, estimate, button, info, divider, features
const subgrid = {
  display: 'grid',
  gridRow: 'span 9',
  gridTemplateRows: 'subgrid',
  rowGap: 0,
}

export default function PlanCard({ plan }: Props) {
  const { t, i18n } = useTranslation()
  const { subscription } = useSubscriptionContext()
  const activeMembersCount = useActiveMembers().length
  const isCurrent = plan.type === (subscription?.type ?? null)
  const isStartup = plan.type === Subscription_Plan_Type_Enum.Startup
  const isRecommended = isStartup && !subscription

  const highlightColor = isCurrent ? 'green' : 'blue'
  const highlight =
    isCurrent || isRecommended ? `${highlightColor}.500` : undefined

  return (
    <Card
      as="section"
      variant="outline"
      mb={5}
      borderColor={highlight}
      boxShadow={
        highlight && `0 0 0 1px var(--chakra-colors-${highlightColor}-500)`
      }
      {...subgrid}
    >
      {highlight && (
        <Badge
          variant="solid"
          colorScheme={highlightColor}
          position="absolute"
          top={0}
          left={5}
          transform="translateY(-50%)"
        >
          {isCurrent
            ? t('SubscriptionPlans.currentPlan')
            : t('SubscriptionPlans.recommended')}
        </Badge>
      )}
      <CardBody {...subgrid}>
        <Flex align="center" gap={3} mb={3}>
          <SubscriptionPlanIcon plan={plan} />
          <Heading as="h3" size="md" flex={1}>
            {plan.title}
          </Heading>
        </Flex>

        <Text color="gray.500">{plan.desc}</Text>

        <Text mt={4} fontSize="3xl" fontWeight="bold" lineHeight="short">
          {plan.price}
        </Text>
        <Text fontSize="sm" color="gray.500">
          {plan.priceInfo}
        </Text>
        <Text fontSize="sm" color="gray.500" mt={2} mb={4}>
          {isStartup &&
            t('SubscriptionPlans.estimate', {
              count: activeMembersCount,
              price: formatPrice(
                activeMembersCount * startupSeatPriceInCents,
                i18n.language,
                0
              ),
            })}
        </Text>

        <PlanAction plan={plan} />

        <Divider my={4} />

        <List spacing={3} alignSelf="start">
          {plan.features.map((feature) => (
            <ListItem key={feature} display="flex" gap={3}>
              <Icon
                as={CheckIcon}
                boxSize={5}
                mt="1px"
                color="green.500"
                aria-hidden
              />
              {feature}
            </ListItem>
          ))}
        </List>
      </CardBody>
    </Card>
  )
}
