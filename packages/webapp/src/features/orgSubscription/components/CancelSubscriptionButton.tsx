import { Button, useDisclosure } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronRightIcon } from 'src/icons'
import CancelSubscriptionModal from '../modals/CancelSubscriptionModal'

interface Props {
  isCanceled: boolean
}

// Stays available with an open invoice: cancelling never depends on a payment
export default function CancelSubscriptionButton({ isCanceled }: Props) {
  const { t } = useTranslation()
  const { isOpen, onOpen, onClose } = useDisclosure()

  return (
    <>
      <Button
        variant="outline"
        h="auto"
        minH={10}
        py={2}
        whiteSpace="normal"
        rightIcon={isCanceled ? undefined : <ChevronRightIcon size="1em" />}
        onClick={onOpen}
        isDisabled={isCanceled}
      >
        {isCanceled
          ? t('SubscriptionPlans.activateOnSubscriptionEnd')
          : t('SubscriptionPlans.downgradePlan')}
      </Button>
      <CancelSubscriptionModal isOpen={isOpen} onClose={onClose} />
    </>
  )
}
