import { PromotionCode } from '@rolebase/shared/model/subscription'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { formatPromotionCode } from './utils/formatStripe'
import { getStripePromotionCode } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
      promotionCode: yup.string().required(),
    })
  )
  .mutation(async (opts): Promise<PromotionCode> => {
    const { orgId, promotionCode } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    return formatPromotionCode(await getStripePromotionCode(promotionCode))
  })
