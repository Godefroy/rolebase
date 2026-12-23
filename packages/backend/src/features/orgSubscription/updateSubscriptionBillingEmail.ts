import { emailSchema } from '@rolebase/shared/schemas'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { getOrgStripeIds } from './utils/getOrgSubscription'
import { updateStripeCustomer } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
      email: emailSchema.required(),
    })
  )
  .mutation(async (opts): Promise<string> => {
    const { orgId, email } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const { customerId } = await getOrgStripeIds(orgId)
    await updateStripeCustomer(customerId, { email })

    return email
  })
