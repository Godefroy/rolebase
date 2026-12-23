import { useDisclosure } from '@chakra-ui/react'
import { CustomerBillingDetails } from '@rolebase/shared/model/subscription'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import UpdateBillingDetailsModal from '../modals/UpdateBillingDetailsModal'
import SettingItem from './SettingItem'

type BillingDetailsSettingItemProps = {
  billingDetails: CustomerBillingDetails | null
}

export default function BillingDetailsSettingItem({
  billingDetails,
}: BillingDetailsSettingItemProps) {
  const { t } = useTranslation()
  const { isOpen, onOpen, onClose } = useDisclosure()
  const formattedAddress = useMemo(() => {
    const address = billingDetails?.address

    if (!address) return null

    const { line1, line2, postal_code, city, country } = address
    const street = [line1, line2, postal_code, city].filter(Boolean).join(' ')
    return [billingDetails.name, [street, country].filter(Boolean).join(', ')]
      .filter(Boolean)
      .join(' - ')
  }, [billingDetails])

  return (
    <>
      <SettingItem
        displayName={t('SubscriptionTabs.accountTab.billingDetails')}
        onEdit={onOpen}
        value={formattedAddress}
        editable
      />
      <UpdateBillingDetailsModal
        size="xl"
        billingDetails={billingDetails}
        isOpen={isOpen}
        onClose={onClose}
      />
    </>
  )
}
