import {
  isSubscriptionActive,
  isSubscriptionEnded,
  SubscriptionIntentResponse,
} from '@rolebase/shared/model/subscription'
import {
  addressSchema,
  subscriptionPlanTypeSchema,
} from '@rolebase/shared/schemas'
import { TRPCError } from '@trpc/server'
import * as yup from 'yup'
import {
  gql,
  Member_Role_Enum,
  Org_Subscription_Set_Input,
  Subscription_Payment_Status_Enum,
} from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { adminRequest } from '../../utils/adminRequest'
import { sha1 } from '../../utils/sha1'
import { getOrgSubscriptionAndActiveMembers } from './utils/getOrgSubscriptionAndActiveMembers'
import { getPlanTypePriceId } from './utils/getPlanTypePriceId'
import { setNullValuesToUndefined } from './utils/setNullValuesToUndefined'
import {
  changeStripeSubscriptionPlan,
  createStripeCustomer,
  createStripeSubscription,
  discardIncompleteStripeSubscription,
  getStripePromotionCode,
  getStripeSubscription,
  hasStripeOpenInvoice,
  updateStripeCustomer,
} from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
      planType: subscriptionPlanTypeSchema,
      address: addressSchema.required(),
      // Name on the invoices, the one of the org by default
      name: yup.string().optional().nullable(),
      promotionCode: yup.string().optional().nullable(),
    })
  )
  .mutation(async (opts): Promise<SubscriptionIntentResponse> => {
    const { orgId, planType, promotionCode, name } = opts.input
    const address = setNullValuesToUndefined(opts.input.address)

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    // Everything that can be refused comes before any change in Stripe
    const priceId = getPlanTypePriceId(planType)
    const promotionCodeId = promotionCode
      ? (await getStripePromotionCode(promotionCode)).id
      : undefined

    const { subscription: orgSubscription, activeMembers: quantity } =
      await getOrgSubscriptionAndActiveMembers(orgId)
    if (quantity === 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'The org has no active member',
      })
    }

    // The status is read from Stripe: the stored one may be a few seconds late
    const current =
      orgSubscription?.stripeSubscriptionId &&
      !isSubscriptionEnded(orgSubscription.status)
        ? await getStripeSubscription(orgSubscription.stripeSubscriptionId)
        : null
    const currentStatus = current?.status as
      Subscription_Payment_Status_Enum | undefined
    const isActive = isSubscriptionActive(currentStatus)

    if (isActive && orgSubscription?.type === planType) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Subscription already active',
      })
    }

    // Payment left unfinished (modal closed, promotion code added afterwards…)
    if (
      current &&
      currentStatus === Subscription_Payment_Status_Enum.Incomplete
    ) {
      await discardIncompleteStripeSubscription(current)
    }

    // Any other unpaid invoice must be settled first
    if (
      orgSubscription &&
      ((await hasStripeOpenInvoice(orgSubscription.stripeCustomerId)) ||
        currentStatus === Subscription_Payment_Status_Enum.Unpaid)
    ) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'An invoice is awaiting payment',
      })
    }

    // Taxes depend on the address, so it is up to date before any invoice
    let customerId = orgSubscription?.stripeCustomerId
    if (customerId) {
      await updateStripeCustomer(customerId, {
        address,
        ...(name ? { name } : {}),
      })
    } else {
      const { org_by_pk: org, user } = await adminRequest(GET_BILLING_CONTACT, {
        orgId,
        userId: opts.ctx.userId!,
      })
      if (!org || !user?.email) throw new TRPCError({ code: 'NOT_FOUND' })

      const customer = await createStripeCustomer({
        email: user.email,
        name: name || org.name,
        address,
        metadata: { orgId },
      })
      customerId = customer.id
      // Stored right away, to be reused if the subscription fails
      await adminRequest(CREATE_ORG_SUBSCRIPTION, {
        orgId,
        customerId,
        type: planType,
      })
    }

    const { subscription, clientSecret } =
      current && isActive
        ? {
            subscription: await changeStripeSubscriptionPlan(
              current,
              priceId,
              quantity,
              promotionCodeId
            ),
            clientSecret: null,
          }
        : await createStripeSubscription(
            { orgId, customerId, priceId, quantity, promotionCodeId },
            // Two identical calls (double click) create one subscription,
            // while starting over after it was stored creates another one
            sha1(
              JSON.stringify([
                'subscribeOrg',
                orgId,
                orgSubscription?.stripeSubscriptionId ?? null,
                customerId,
                priceId,
                quantity,
                promotionCodeId ?? null,
                address,
              ])
            )
          )

    await adminRequest(UPDATE_ORG_SUBSCRIPTION, {
      orgId,
      values: {
        stripeSubscriptionId: subscription.id,
        status: subscription.status as Subscription_Payment_Status_Enum,
        type: planType,
      } satisfies Org_Subscription_Set_Input,
    })

    const item = subscription.items.data[0]
    return {
      subscriptionId: subscription.id,
      clientSecret: clientSecret ?? '',
      // Nothing to pay in the app: free first invoice, or change of plan
      // charged on the known payment method
      isFreeOrTrial: !clientSecret,
      price: {
        quantity: item.quantity ?? 0,
        totalPerSeatInCents: item.price.unit_amount ?? 0,
      },
    }
  })

const GET_BILLING_CONTACT = gql(`
  query getSubscriptionBillingContact($orgId: uuid!, $userId: uuid!) {
    org_by_pk(id: $orgId) {
      name
    }
    user(id: $userId) {
      email
    }
  }
`)

const CREATE_ORG_SUBSCRIPTION = gql(`
  mutation createOrgSubscription(
    $orgId: uuid!
    $customerId: String!
    $type: subscription_plan_type_enum!
  ) {
    insert_org_subscription_one(
      object: {
        orgId: $orgId
        stripeCustomerId: $customerId
        type: $type
        status: incomplete
      }
    ) {
      id
    }
  }
`)

const UPDATE_ORG_SUBSCRIPTION = gql(`
  mutation updateOrgSubscription(
    $orgId: uuid!
    $values: org_subscription_set_input!
  ) {
    update_org_subscription(where: { orgId: { _eq: $orgId } }, _set: $values) {
      affected_rows
    }
  }
`)
