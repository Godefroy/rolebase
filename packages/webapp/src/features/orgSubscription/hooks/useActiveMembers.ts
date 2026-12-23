import { useOrgContext } from '@/org/contexts/OrgContext'
import { useMemo } from 'react'

// Members linked to an account, which are the ones billed
export default function useActiveMembers() {
  const members = useOrgContext().orgData?.members
  return useMemo(
    () => members?.filter((member) => !!member.userId) ?? [],
    [members]
  )
}
