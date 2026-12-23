import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Box,
  Heading,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

const questions = ['activeMember', 'invoice', 'change', 'end'] as const

export default function SubscriptionFaq() {
  const { t } = useTranslation()

  return (
    <Box>
      <Heading as="h2" size="md" mb={4}>
        {t('SubscriptionFaq.heading')}
      </Heading>
      <Accordion allowToggle>
        {questions.map((question) => (
          <AccordionItem key={question}>
            <AccordionButton px={2} py={3}>
              <Box flex={1} textAlign="left" fontWeight="semibold">
                {t(`SubscriptionFaq.${question}.question`)}
              </Box>
              <AccordionIcon />
            </AccordionButton>
            <AccordionPanel px={2} pb={4} maxW="3xl">
              {t(`SubscriptionFaq.${question}.answer`)}
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </Box>
  )
}
