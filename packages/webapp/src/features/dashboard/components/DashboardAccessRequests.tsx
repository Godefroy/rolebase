import OrgAccessRequestItem from '@/member/components/OrgAccessRequestItem'
import useOrgAccessRequests from '@/member/hooks/useOrgAccessRequests'
import useOrgAdmin from '@/member/hooks/useOrgAdmin'
import { useOrgContext } from '@/org/contexts/OrgContext'
import { Card, CardBody, Heading, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

// Requests to join the org, answered right from the home page by admins
export default function DashboardAccessRequests() {
  const { t } = useTranslation()
  const { orgId, org } = useOrgContext()
  const isAdmin = useOrgAdmin()
  const { requests, refresh } = useOrgAccessRequests(orgId, isAdmin)

  if (!isAdmin || requests.length === 0) return null

  return (
    <Card boxShadow="none">
      <CardBody p={4}>
        <Heading as="h2" size="md" mb={4}>
          {t('DashboardAccessRequests.title', {
            count: requests.length,
            org: org?.name,
          })}
        </Heading>
        <VStack spacing={2} align="stretch">
          {requests.map((request) => (
            <OrgAccessRequestItem
              key={request.id}
              request={request}
              onDecided={refresh}
            />
          ))}
        </VStack>
      </CardBody>
    </Card>
  )
}
