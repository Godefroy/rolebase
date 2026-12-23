import { useDisclosure } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import UpdatePaymentMethodModal from '../modals/UpdatePaymentMethodModal'
import PaymentMethodLabel from './PaymentMethodLabel'
import SettingItem from './SettingItem'

export default function PaymentMethodSettingItem() {
  const { t } = useTranslation()
  const { isOpen, onOpen, onClose } = useDisclosure()

  return (
    <>
      <SettingItem
        label={t('SubscriptionTabs.accountTab.paymentMethod')}
        onEdit={onOpen}
      >
        <PaymentMethodLabel />
      </SettingItem>
      {isOpen && (
        <UpdatePaymentMethodModal size="lg" isOpen onClose={onClose} />
      )}
    </>
  )
}
