// Use this hook only in useDbOrgEditActions. Elsewhere, get the action from
// useOrgEditActions() so the active OrgContext implementation applies.
import useCreateLog from '@/log/hooks/useCreateLog'
import { useOrgContext } from '@/org/contexts/OrgContext'
import { useUpdateCircleMutation } from '@gql'
import { EntityChangeType, LogType } from '@rolebase/shared/model/log'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

export default function useMoveCircle() {
  const [updateCircle] = useUpdateCircleMutation()
  const createLog = useCreateLog()
  const { getOrgData } = useOrgContext()
  const { t } = useTranslation()

  return useCallback(
    async (circleId: string, targetCircleId: string | null) => {
      // Check against the freshest org state: moving a circle under itself or
      // one of its descendants would create a parentId cycle
      if (!getOrgData()?.canMoveCircleTo(circleId, targetCircleId)) {
        throw new Error(t('GraphActions.moveIntoItself'))
      }

      const { data, errors } = await updateCircle({
        variables: { id: circleId, values: { parentId: targetCircleId } },
      })
      const result = data?.update_circle_by_pk
      if (errors || !result) throw errors?.[0]

      // Log changes
      const circle = getOrgData()?.getCircle(circleId)
      if (!circle) return
      createLog({
        display: {
          type: LogType.CircleMove,
          id: circleId,
          name: result.role.name,
          parentId: targetCircleId,
          parentName: result?.parent?.role?.name || null,
        },
        changes: {
          circles: [
            {
              type: EntityChangeType.Update,
              id: circleId,
              prevData: { parentId: circle.parentId },
              newData: { parentId: targetCircleId },
            },
          ],
        },
      })
    },
    [t]
  )
}
