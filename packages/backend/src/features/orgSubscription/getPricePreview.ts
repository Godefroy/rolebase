import { PricePreview } from '@rolebase/shared/model/subscription'
import {
  addressSchema,
  subscriptionPlanTypeSchema,
} from '@rolebase/shared/schemas'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { formatPromotionCode } from './utils/formatStripe'
import { getOrgSubscriptionAndActiveMembers } from './utils/getOrgSubscriptionAndActiveMembers'
import { getPlanTypePriceId } from './utils/getPlanTypePriceId'
import { setNullValuesToUndefined } from './utils/setNullValuesToUndefined'
import {
  getStripePromotionCode,
  previewStripeSubscription,
} from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
      promotionCode: yup.string().nullable(),
      address: addressSchema.required(),
      planType: subscriptionPlanTypeSchema,
    })
  )
  .query(async (opts): Promise<PricePreview> => {
    const { orgId, promotionCode, address, planType } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const priceId = getPlanTypePriceId(planType)
    const promotion = promotionCode
      ? await getStripePromotionCode(promotionCode)
      : undefined
    const { activeMembers } = await getOrgSubscriptionAndActiveMembers(orgId)

    const { invoice, taxRate } = await previewStripeSubscription({
      priceId,
      quantity: activeMembers,
      address: setNullValuesToUndefined(address),
      promotionCodeId: promotion?.id,
    })
    const sum = (amounts: { amount: number }[] | null) =>
      amounts?.reduce((total, { amount }) => total + amount, 0) ?? 0

    return {
      subTotalPerSeatInCents:
        invoice.lines.data[0]?.pricing?.unit_amount_decimal?.toNumber() ?? 0,
      quantity: activeMembers,
      subTotalInCents: invoice.subtotal,
      discountInCents: sum(invoice.total_discount_amounts),
      totalInCents: invoice.total,
      promotionCode: promotion ? formatPromotionCode(promotion) : null,
      tax: taxRate
        ? { percentage: taxRate.percentage, amount: sum(invoice.total_taxes) }
        : null,
    }
  })
