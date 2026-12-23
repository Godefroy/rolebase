import { Button, Text } from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import useFormatDate from '../hooks/useFormatDate'
import { SubscriptionPlan } from '../plansTypes'
import CancelSubscriptionButton from './CancelSubscriptionButton'
import ContactPlanButton from './ContactPlanButton'
import ResumeSubscriptionButton from './ResumeSubscriptionButton'
import SubscribeButton from './SubscribeButton'

interface Props {
  plan: SubscriptionPlan
}

// Button to switch to a plan, and what happens then
export default function PlanAction({ plan }: Props) {
  const { t } = useTranslation()
  const formatDate = useFormatDate()
  const { subscription, openInvoice } = useSubscriptionContext()
  const { expiresAt, upcomingInvoice } = subscription ?? {}
  const isCurrent = plan.type === (subscription?.type ?? null)

  const getAction = () => {
    if (isCurrent && expiresAt) {
      return {
        button: <ResumeSubscriptionButton w="100%" />,
        info: t('SubscriptionPlans.resumeInfo'),
      }
    }
    if (isCurrent) {
      return {
        button: (
          <Button w="100%" isDisabled>
            {t('SubscriptionPlans.yourPlan')}
          </Button>
        ),
      }
    }
    if (plan.type === null) {
      return expiresAt
        ? {
            button: (
              <Button w="100%" isDisabled>
                {t('SubscriptionPlans.scheduled')}
              </Button>
            ),
            info: t('SubscriptionPlans.startsOn', {
              date: formatDate(expiresAt),
            }),
          }
        : {
            button: (
              <CancelSubscriptionButton
                w="100%"
                px={2}
                h="auto"
                minH={10}
                py={2}
                whiteSpace="normal"
                variant="outline"
              >
                {t('SubscriptionPlans.backToFree')}
              </CancelSubscriptionButton>
            ),
            info: upcomingInvoice
              ? t('SubscriptionPlans.startsOn', {
                  date: formatDate(upcomingInvoice.nextPayment),
                })
              : t('SubscriptionPlans.startsAtPeriodEnd'),
          }
    }
    if (plan.type === Subscription_Plan_Type_Enum.Business) {
      return {
        button: <ContactPlanButton w="100%" />,
        info: t('SubscriptionPlans.contactInfo'),
      }
    }
    return {
      button: (
        <SubscribeButton
          planType={plan.type}
          w="100%"
          variant={subscription ? 'outline' : 'solid'}
          colorScheme={subscription ? 'gray' : 'blue'}
        >
          {t('SubscriptionPlans.switchTo', { plan: plan.title })}
        </SubscribeButton>
      ),
      info: openInvoice
        ? t('SubscriptionTabs.openInvoice.blocked')
        : subscription
          ? t('SubscriptionPlans.switchInfo')
          : t('SubscriptionPlans.subscribeInfo'),
    }
  }

  const { button, info } = getAction()

  return (
    <>
      {button}
      <Text mt={2} fontSize="sm" color="gray.500" textAlign="center">
        {info}
      </Text>
    </>
  )
}
