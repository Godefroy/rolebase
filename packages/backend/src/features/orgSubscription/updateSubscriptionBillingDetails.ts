import { CustomerBillingDetails } from '@rolebase/shared/model/subscription'
import { billingDetailsSchema } from '@rolebase/shared/schemas'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { getOrgStripeIds } from './utils/getOrgSubscription'
import { setNullValuesToUndefined } from './utils/setNullValuesToUndefined'
import { updateStripeCustomer } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
      billingDetails: billingDetailsSchema.required(),
    })
  )
  .mutation(async (opts): Promise<CustomerBillingDetails> => {
    const { orgId, billingDetails } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const { customerId } = await getOrgStripeIds(orgId)
    const details = setNullValuesToUndefined({
      ...billingDetails,
      address:
        billingDetails.address &&
        setNullValuesToUndefined(billingDetails.address),
    })
    await updateStripeCustomer(customerId, details)

    return details
  })
