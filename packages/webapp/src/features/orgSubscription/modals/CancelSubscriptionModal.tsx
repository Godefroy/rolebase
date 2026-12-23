import { useOrgContext } from '@/org/contexts/OrgContext'
import {
  Button,
  ListItem,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  UnorderedList,
  UseModalProps,
  useToast,
} from '@chakra-ui/react'
import { SubscriptionLimits } from '@rolebase/shared/model/subscription'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { track } from 'src/analytics'
import { trpc } from 'src/trpc'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import useActiveMembers from '../hooks/useActiveMembers'
import useFormatDate from '../hooks/useFormatDate'
import useSubscriptionPlan from '../hooks/useSubscriptionPlan'

export default function CancelSubscriptionModal(modalProps: UseModalProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const toast = useToast()
  const { orgId } = useOrgContext()
  const { subscription, refetch } = useSubscriptionContext()
  const plan = useSubscriptionPlan(subscription?.type ?? null)
  const formatDate = useFormatDate()
  const membersOverLimit = useActiveMembers().length - SubscriptionLimits.free
  // The next invoice would start the period that won't take place
  const endDate = subscription?.upcomingInvoice?.nextPayment

  const handleCancel = async () => {
    setLoading(true)

    try {
      const { cancelAt } = await trpc.orgSubscription.unsubscribeOrg.mutate({
        orgId: orgId ?? '',
      })
      track('subscription_cancelled')
      toast({
        title: t('SubscriptionPlans.unsubscribeDate', {
          date: formatDate(cancelAt),
        }),
        status: 'success',
      })
      await refetch()
      modalProps.onClose()
    } catch {
      toast({
        title: t('common.errorRetry'),
        description: t('common.errorContact'),
        status: 'error',
        duration: 10000,
        isClosable: true,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal size="xl" {...modalProps}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {t('SubscriptionTabs.cancelSubscriptionModal.heading', {
            plan: plan.title,
          })}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <UnorderedList spacing={2}>
            <ListItem>
              {endDate
                ? t('SubscriptionTabs.cancelSubscriptionModal.activeUntil', {
                    date: formatDate(endDate),
                  })
                : t('SubscriptionTabs.cancelSubscriptionModal.activeUntilEnd')}
            </ListItem>
            <ListItem>
              {t('SubscriptionTabs.cancelSubscriptionModal.limit', {
                limit: SubscriptionLimits.free,
              })}{' '}
              {membersOverLimit > 0 && (
                <Text as="span" fontWeight="semibold">
                  {t('SubscriptionPlans.membersLosingAccess', {
                    count: membersOverLimit,
                  })}
                </Text>
              )}
            </ListItem>
            <ListItem>
              {t('SubscriptionTabs.cancelSubscriptionModal.data')}
            </ListItem>
            <ListItem>
              {t('SubscriptionTabs.cancelSubscriptionModal.resume')}
            </ListItem>
          </UnorderedList>
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" onClick={modalProps.onClose}>
            {t('SubscriptionTabs.cancelSubscriptionModal.keep')}
          </Button>
          <Button colorScheme="red" isLoading={loading} onClick={handleCancel}>
            {t('SubscriptionTabs.cancelSubscriptionModal.confirm')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
