import { Button, ButtonProps } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { EmailIcon } from 'src/icons'

export default function ContactPlanButton(buttonProps: ButtonProps) {
  const { t, i18n } = useTranslation()

  return (
    <Button
      as="a"
      href={`/${i18n.language}/contact`}
      target="_blank"
      variant="outline"
      leftIcon={<EmailIcon size={18} />}
      {...buttonProps}
    >
      {t('SubscriptionPlans.contactUs')}
    </Button>
  )
}
