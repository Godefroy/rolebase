import { PricePreview } from '@rolebase/shared/model/subscription'
import {
  addressSchema,
  subscriptionPlanTypeSchema,
} from '@rolebase/shared/schemas'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { getOrgSubscriptionAndActiveMembers } from './utils/getOrgSubscriptionAndActiveMembers'
import { getPlanTypePriceId } from './utils/getPlanTypePriceId'
import { setNullValuesToUndefined } from './utils/setNullValuesToUndefined'
import { getPricePreview } from './utils/stripe'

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

    const { activeMembers } = await getOrgSubscriptionAndActiveMembers(orgId)

    // TODO: retrieve priceId and quantity
    const { coupon, price, taxRate } = await getPricePreview(
      getPlanTypePriceId(planType),
      activeMembers,
      setNullValuesToUndefined(address),
      promotionCode
    )

    const line = price.lines.data[0]
    const tax = price.total_taxes?.[0]
    const couponDetails = coupon?.promotion.coupon

    return {
      subTotalPerSeatInCents:
        line?.pricing?.unit_amount_decimal?.toNumber() ?? 0,
      quantity: line?.quantity ?? 0,
      promotionCode:
        coupon && couponDetails
          ? {
              id: couponDetails.id,
              amountOff: couponDetails.amount_off,
              duration: {
                type: couponDetails.duration,
                durationInMonth: couponDetails.duration_in_months,
              },
              name: couponDetails.name ?? '',
              percentOff: couponDetails.percent_off,
              restrictions: {
                ...coupon.restrictions,
              },
            }
          : null,
      tax:
        tax && taxRate
          ? {
              percentage: taxRate.percentage,
              amount: tax.amount,
            }
          : null,
    }
  })
