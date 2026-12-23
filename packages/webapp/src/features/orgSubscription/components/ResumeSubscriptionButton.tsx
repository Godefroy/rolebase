import { useOrgContext } from '@/org/contexts/OrgContext'
import { Button, ButtonProps, useToast } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trpc } from 'src/trpc'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'

// Cancels a scheduled cancellation
export default function ResumeSubscriptionButton(buttonProps: ButtonProps) {
  const { t } = useTranslation()
  const { orgId } = useOrgContext()
  const { refetch } = useSubscriptionContext()
  const toast = useToast()
  const [loading, setLoading] = useState(false)

  const handleResume = async () => {
    if (!orgId) return
    setLoading(true)
    try {
      await trpc.orgSubscription.resumeSubscription.mutate({ orgId })
      toast({
        title: t('SubscriptionPlans.subscriptionResumed'),
        status: 'success',
      })
      await refetch()
    } catch {
      toast({
        title: t('common.errorRetry'),
        description: t('common.errorContact'),
        status: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      colorScheme="blue"
      isLoading={loading}
      onClick={handleResume}
      {...buttonProps}
    >
      {t('SubscriptionPlans.resume')}
    </Button>
  )
}
