import { useOrgContext } from '@/org/contexts/OrgContext'
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Card,
  Divider,
  Flex,
  HStack,
  Heading,
  Input,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import {
  CustomerBillingDetails,
  PricePreview,
} from '@rolebase/shared/model/subscription'
import React, { KeyboardEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trpc } from 'src/trpc'
import useSubscriptionPlan from '../hooks/useSubscriptionPlan'
import { formatPrice } from '../utils/formatPrice'
import PriceRow from './PriceRow'

interface Props {
  planType: Subscription_Plan_Type_Enum
  billingDetails: CustomerBillingDetails
  // Code applied to the price
  promoCode: string | undefined
  onPromoCodeChange(promoCode: string | undefined): void
}

export default function SubscriptionSummary({
  planType,
  billingDetails,
  promoCode,
  onPromoCodeChange,
}: Props) {
  const { t, i18n } = useTranslation()
  const plan = useSubscriptionPlan(planType)
  const format = (cents: number) => formatPrice(cents, i18n.language)
  const { orgId } = useOrgContext()
  const [codeInput, setCodeInput] = useState(promoCode ?? '')
  const [price, setPrice] = useState<PricePreview>()
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(false)

  const { address, name } = billingDetails
  const details = [
    name,
    address?.line1,
    address?.line2,
    [address?.postal_code, address?.city].filter(Boolean).join(' '),
    address?.state,
    address?.country,
  ].filter(Boolean)

  const loadPrice = async (newPromoCode: string | undefined) => {
    if (!orgId || !address) return
    setLoading(true)
    setError(undefined)
    try {
      setPrice(
        await trpc.orgSubscription.getPricePreview.query({
          orgId,
          promotionCode: newPromoCode,
          planType,
          address,
        })
      )
      onPromoCodeChange(newPromoCode)
    } catch {
      // The price and code already applied are kept
      setError(
        newPromoCode && newPromoCode !== promoCode
          ? t('SubscriptionTabs.paymentModal.invalidPromotionCode')
          : t('common.errorRetry')
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPrice(promoCode)
  }, [])

  const handleApply = () => loadPrice(codeInput.trim() || undefined)

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    handleApply()
  }

  const promotion = price?.promotionCode

  return (
    <VStack w="100%" align="stretch" spacing="2">
      <Card p="3" variant="outline">
        <Heading as="h4" fontSize="md" mb="4">
          {t('SubscriptionTabs.paymentModal.details')}
        </Heading>
        {details.map((detail, index) => (
          <Text key={index} color="gray.600" _dark={{ color: 'gray.200' }}>
            {detail}
          </Text>
        ))}
      </Card>

      <Card p="3" variant="outline">
        <Heading as="h4" fontSize="md" mb="4">
          {t('SubscriptionTabs.paymentModal.payment')}
        </Heading>

        {loading && (
          <HStack justify="center">
            <Spinner size="xl" />
          </HStack>
        )}

        {!loading && price && (
          <Box>
            <PriceRow label={t('SubscriptionTabs.paymentModal.subscription')}>
              {plan.title}
            </PriceRow>
            <PriceRow label={t('SubscriptionTabs.paymentModal.pricePerSeat')}>
              {format(price.subTotalPerSeatInCents)}
            </PriceRow>
            <PriceRow
              label={t('SubscriptionTabs.paymentModal.nbSeat', {
                count: price.quantity,
              })}
            >
              {price.quantity}
            </PriceRow>

            <Divider mt="1" mb="2" />

            <PriceRow label={t('SubscriptionTabs.paymentModal.subTotal')}>
              {t('SubscriptionTabs.paymentModal.pricePerMonth', {
                price: format(price.subTotalInCents),
              })}
            </PriceRow>
            {promotion && (
              <PriceRow
                label={t('SubscriptionTabs.paymentModal.discount', {
                  name: promotion.name || promotion.id,
                })}
              >
                -{format(price.discountInCents)}
              </PriceRow>
            )}
            {price.tax && (
              <PriceRow
                label={t('SubscriptionTabs.paymentModal.vat', {
                  percentage: price.tax.percentage,
                })}
              >
                {format(price.tax.amount)}
              </PriceRow>
            )}
            <PriceRow label={t('SubscriptionTabs.paymentModal.total')} isTotal>
              {format(price.totalInCents)}
            </PriceRow>

            {promotion && promotion.duration.type !== 'forever' && (
              <Text fontSize={12} textAlign="right">
                {promotion.duration.durationInMonth
                  ? t('SubscriptionTabs.paymentModal.duration', {
                      price: format(price.subTotalInCents),
                      durationInMonth: promotion.duration.durationInMonth,
                    })
                  : t('SubscriptionTabs.paymentModal.durationOnce', {
                      price: format(price.subTotalInCents),
                    })}
              </Text>
            )}
          </Box>
        )}
      </Card>

      <Flex mt="3" gap="2">
        <Input
          value={codeInput}
          placeholder={t('SubscriptionTabs.paymentModal.promotionPlaceholder')}
          aria-label={t('SubscriptionTabs.paymentModal.promotionPlaceholder')}
          onChange={(e) => setCodeInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button isLoading={loading} onClick={handleApply}>
          {t('common.apply')}
        </Button>
      </Flex>
      {error && (
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          {error}
        </Alert>
      )}
    </VStack>
  )
}
