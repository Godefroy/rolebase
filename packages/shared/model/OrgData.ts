import {
  CircleFragment,
  CircleLinkFragment,
  CircleMemberFragment,
  Governance_Mode_Enum,
  MemberFragment,
  Member_Role_Enum,
  RoleSummaryFragment,
  ThreadFragment,
} from '../gql'
import { LogDisplay, LogType } from '../model/log'
import { Participant } from '../model/member'
import { EntityWithScope, ParticipantsScope } from '../model/participants'

// A circle member joined with its member entity.
export interface CircleMemberJoined {
  id: string
  member: MemberFragment
}

// What a member is allowed to edit on a circle (before the read-only `editable`
// gate applied by the caller). Mirrored by the Hasura permissions on the
// circle, role, circle_link and circle_member tables.
export interface CirclePermissions {
  canEditCircle: boolean
  canEditRole: boolean
  canEditMembers: boolean
  canEditSubCircles: boolean
  canEditSubCirclesParentLinks: boolean
}

const noCirclePermissions: CirclePermissions = {
  canEditCircle: false,
  canEditRole: false,
  canEditMembers: false,
  canEditSubCircles: false,
  canEditSubCirclesParentLinks: false,
}

// The current member acting as a leader of a circle (proposal editor): they are
// added to that circle's leaders, which propagates to participants and to the
// owner checks of its sub-circles.
export interface ActingLeader {
  circleId: string
  member: MemberFragment
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name)

// Inputs to build an OrgData. The first five fields match the OrgData GraphQL
// fragment, so a query result can be passed almost as-is.
export interface OrgDataInput {
  circles: CircleFragment[]
  circleMembers: CircleMemberFragment[]
  circleLinks: CircleLinkFragment[]
  roles: RoleSummaryFragment[]
  members: MemberFragment[]
  // The org's governance mode, used by getCirclePermissions.
  governanceMode: Governance_Mode_Enum
  // The current member acting as a leader of a circle (proposal editor).
  actingLeader?: ActingLeader
  // When true, archived circles/roles are indexed too (so an archived subtree
  // can be walked, e.g. to restore it). Members and links stay active-only so
  // leadership and permission checks remain correct.
  includeArchived?: boolean
}

// Indexed view of an org's structure: the single org data object, holding the
// active entities and the lookups + operations over them. Nothing materializes
// a nested CircleFull tree anymore.
//
// Instances are immutable after construction (callers always create a fresh
// OrgData rather than mutating one), so pure traversals are memoized on demand.
// All accessors return readonly views: never mutate them, doing so would corrupt
// the indexes and caches.
export class OrgData {
  // Active entities (archived filtered out), members sorted by name
  readonly circles: readonly CircleFragment[]
  readonly members: readonly MemberFragment[]
  readonly roles: readonly RoleSummaryFragment[]

  // The org's governance mode, used by getCirclePermissions.
  readonly governanceMode: Governance_Mode_Enum
  // The current member acting as a leader of a circle (proposal editor).
  private readonly actingLeader?: ActingLeader

  // By-id lookups (also index archived circles/roles, so an archived
  // circle/role can still be resolved when its panel is opened)
  readonly circleById: ReadonlyMap<string, CircleFragment>
  readonly roleById: ReadonlyMap<string, RoleSummaryFragment>
  readonly memberById: ReadonlyMap<string, MemberFragment>

  // Forward and inverse relation indexes
  private readonly membersByCircle = new Map<string, CircleMemberJoined[]>()
  private readonly linksByCircle = new Map<string, CircleLinkFragment[]>()
  private readonly childrenByCircle = new Map<string, CircleFragment[]>()
  private readonly circlesByMember = new Map<string, CircleFragment[]>()

  // On-demand caches for pure derivations
  private readonly hueCache = new Map<string, number | null>()
  private readonly leadersCache = new Map<string, readonly Participant[]>()
  private readonly participantsCache = new Map<string, readonly Participant[]>()
  private readonly deepParticipantsCache = new Map<
    string,
    readonly Participant[]
  >()
  private readonly participantCirclesCache = new Map<
    string,
    readonly CircleFragment[]
  >()
  private activeMembersList?: readonly MemberFragment[]
  private orgOwnersList?: readonly MemberFragment[]

  constructor(input: OrgDataInput) {
    const {
      circles,
      circleMembers,
      circleLinks,
      roles,
      members,
      governanceMode,
      actingLeader,
      includeArchived = false,
    } = input
    this.governanceMode = governanceMode
    this.actingLeader = actingLeader

    // Exclude archived circles and members: the subscription returns only
    // active ones, but the proposal draft and the demo mark them archived in
    // place (in-memory "delete").
    const indexedCircles = includeArchived
      ? circles
      : circles.filter((c) => c.archivedAt == null)
    this.circles = indexedCircles
    this.members = members.filter((m) => m.archivedAt == null).sort(byName)
    this.roles = roles
    this.circleById = new Map(indexedCircles.map((c) => [c.id, c]))
    this.roleById = new Map(roles.map((r) => [r.id, r]))
    this.memberById = new Map(this.members.map((m) => [m.id, m]))

    for (const cm of circleMembers) {
      if (cm.archivedAt != null) continue
      const circle = this.circleById.get(cm.circleId)
      if (!circle) continue
      const member = this.memberById.get(cm.memberId)
      if (!member) continue

      // Forward: members of a circle
      const list = this.membersByCircle.get(cm.circleId)
      const entry = { id: cm.id, member }
      if (list) list.push(entry)
      else this.membersByCircle.set(cm.circleId, [entry])

      // Inverse: circles a member is a direct member of
      const circleList = this.circlesByMember.get(cm.memberId)
      if (circleList) circleList.push(circle)
      else this.circlesByMember.set(cm.memberId, [circle])
    }

    for (const cl of circleLinks) {
      if (cl.archivedAt != null || !this.circleById.has(cl.parentId)) continue
      const list = this.linksByCircle.get(cl.parentId)
      if (list) list.push(cl)
      else this.linksByCircle.set(cl.parentId, [cl])
    }

    for (const c of indexedCircles) {
      if (!c.parentId) continue
      const list = this.childrenByCircle.get(c.parentId)
      if (list) list.push(c)
      else this.childrenByCircle.set(c.parentId, [c])
    }
  }

  // ---- Internal helpers ----

  // Direct parent of a circle, if any.
  private parentOf(circle: CircleFragment): CircleFragment | undefined {
    return circle.parentId ? this.circleById.get(circle.parentId) : undefined
  }

  // Whether a circle represents its parent (a "representant" / parent link).
  private isParentLink(circle: CircleFragment): boolean {
    return !!this.roleById.get(circle.roleId)?.parentLink
  }

  // Members representing a circle through its parent-link sub-circles.
  private representativesOf(circleId: string): Participant[] {
    return this.childrenOf(circleId)
      .filter((c) => this.isParentLink(c))
      .flatMap((c) =>
        this.membersOf(c.id).map(({ member }): Participant => ({
          circleId: c.id,
          member,
        }))
      )
  }

  // ---- By-id lookups ----

  getCircle(id?: string): CircleFragment | undefined {
    return id ? this.circleById.get(id) : undefined
  }
  getRole(id?: string): RoleSummaryFragment | undefined {
    return id ? this.roleById.get(id) : undefined
  }
  getMember(id?: string): MemberFragment | undefined {
    return id ? this.memberById.get(id) : undefined
  }
  // Members linked to a user account (those who have actually joined).
  getActiveMembers(): readonly MemberFragment[] {
    return (this.activeMembersList ??= this.members.filter((m) => !!m.userId))
  }
  // Owners of the organization, who may act on any circle in any governance
  // mode. Every "who can do this" list ends with them.
  getOrgOwners(): readonly MemberFragment[] {
    return (this.orgOwnersList ??= this.members.filter(
      (m) => m.role === Member_Role_Enum.Owner
    ))
  }

  // ---- Relations ----

  membersOf(circleId: string): readonly CircleMemberJoined[] {
    return this.membersByCircle.get(circleId) ?? []
  }
  linksOf(circleId: string): readonly CircleLinkFragment[] {
    return this.linksByCircle.get(circleId) ?? []
  }
  // Circles that invited a circle through a link (the link host circles).
  invitingCirclesOf(circleId: string): readonly CircleFragment[] {
    return this.circles.filter((c) =>
      this.linksOf(c.id).some((link) => link.circleId === circleId)
    )
  }
  // Circles invited into a circle through its links.
  invitedCirclesOf(circleId: string): readonly CircleFragment[] {
    return this.linksOf(circleId)
      .map((link) => this.circleById.get(link.circleId))
      .filter((c): c is CircleFragment => c !== undefined)
  }
  // Direct children of a circle.
  childrenOf(circleId: string): readonly CircleFragment[] {
    return this.childrenByCircle.get(circleId) ?? []
  }
  // All descendants of a circle (children, recursively). Every traversal of
  // parentId keeps track of the circles already seen, so a cycle in the data
  // (A parent of B, B parent of A) ends the walk instead of looping forever.
  descendantsOf(circleId: string): readonly CircleFragment[] {
    const seen = new Set<string>([circleId])
    const walk = (id: string): CircleFragment[] =>
      this.childrenOf(id).flatMap((c) => {
        if (seen.has(c.id)) return []
        seen.add(c.id)
        return [c, ...walk(c.id)]
      })
    return walk(circleId)
  }
  // Ancestors of a circle, from the root down to its direct parent.
  parentsOf(circle: CircleFragment): readonly CircleFragment[] {
    const parents: CircleFragment[] = []
    const seen = new Set<string>([circle.id])
    let parent = this.parentOf(circle)
    while (parent && !seen.has(parent.id)) {
      seen.add(parent.id)
      parents.unshift(parent)
      parent = this.parentOf(parent)
    }
    return parents
  }
  // Whether a circle can be moved under a target without creating a cycle:
  // the target must be neither the circle itself nor one of its descendants.
  // A null target (root) is always valid.
  canMoveCircleTo(circleId: string, targetCircleId: string | null): boolean {
    if (!targetCircleId) return true
    if (targetCircleId === circleId) return false
    return !this.andParentsOf(targetCircleId).some((c) => c.id === circleId)
  }
  // Ancestors of a circle plus the circle itself (root first).
  andParentsOf(circleId: string): readonly CircleFragment[] {
    const circle = this.circleById.get(circleId)
    if (!circle) return []
    return [...this.parentsOf(circle), circle]
  }

  // ---- Color ----

  // Resolve a circle's color hue on demand: its role's colorHue, or the nearest
  // parent whose role defines one. Cached per circle.
  getColor(circleId: string): number | null {
    const cached = this.hueCache.get(circleId)
    if (cached !== undefined) return cached

    let current: CircleFragment | undefined = this.circleById.get(circleId)
    let hue: number | null = null
    const seen = new Set<string>()
    while (current && !seen.has(current.id)) {
      seen.add(current.id)
      const role = this.roleById.get(current.roleId)
      if (role && typeof role.colorHue === 'number') {
        hue = role.colorHue
        break
      }
      current = this.parentOf(current)
    }

    this.hueCache.set(circleId, hue)
    return hue
  }

  // ---- Participants ----

  getLeaders(circleId: string): readonly Participant[] {
    if (!this.circleById.has(circleId)) return []

    const cached = this.leadersCache.get(circleId)
    if (cached) return cached

    // Sub-circle leaders (parent-link circles)
    const leaders = this.representativesOf(circleId)

    // If no representant, take direct members
    let result =
      leaders.length !== 0
        ? leaders
        : this.membersOf(circleId).map(({ member }): Participant => ({
            circleId,
            member,
          }))

    // Acting leader (proposal editor): current member acts as a leader here
    const acting = this.actingLeader
    if (
      acting &&
      acting.circleId === circleId &&
      !result.some((p) => p.member.id === acting.member.id)
    ) {
      result = [...result, { circleId, member: acting.member }]
    }

    this.leadersCache.set(circleId, result)
    return result
  }

  getParticipants(
    circleId: string,
    includeChildren = false
  ): readonly Participant[] {
    if (includeChildren) {
      const cached = this.deepParticipantsCache.get(circleId)
      if (cached) return cached

      // Track visited circles so a parentId cycle ends the recursion
      const seen = new Set<string>()
      const collect = (id: string): Participant[] => {
        if (seen.has(id)) return []
        seen.add(id)
        const subCirclesParticipants = this.childrenOf(id)
          // Skip leaders (already in participants)
          .filter((c) => !this.isParentLink(c))
          .flatMap((c) => collect(c.id))
        return [...subCirclesParticipants, ...this.getParticipants(id)]
      }
      const result = collect(circleId)

      this.deepParticipantsCache.set(circleId, result)
      return result
    }

    if (!this.circleById.has(circleId)) return []

    const cached = this.participantsCache.get(circleId)
    if (cached) return cached

    let hasLeader = false

    // Leaders of roles and sub-circles
    const leaders = this.childrenOf(circleId).flatMap((c) => {
      if (this.isParentLink(c)) {
        const cMembers = this.membersOf(c.id)
        if (cMembers.length > 0) hasLeader = true
        return cMembers.map(({ member }): Participant => ({
          circleId: c.id,
          member,
          leader: true,
        }))
      } else {
        return this.getLeaders(c.id).map((p) => ({ ...p, circleId: c.id }))
      }
    })

    // Direct members
    const directParticipants = this.membersOf(circleId).map(
      ({ member }): Participant => ({ circleId, member, leader: !hasLeader })
    )

    // Links to other circles
    const links = this.linksOf(circleId)
      .flatMap((link) =>
        this.getLeaders(link.circleId).map((p) => ({
          ...p,
          circleId: link.circleId,
        }))
      )
      .map((p) => ({ ...p, invited: true }))

    const result = [...leaders, ...directParticipants, ...links]
    this.participantsCache.set(circleId, result)
    return result
  }

  // Circles where a member participates (directly or as a representant)
  getParticipantCircles(memberId: string): readonly CircleFragment[] {
    const cached = this.participantCirclesCache.get(memberId)
    if (cached) return cached

    const directMemberCircles = this.circlesByMember.get(memberId) ?? []

    const leaderCircles: CircleFragment[] = []

    const participantCircles = directMemberCircles.reduce<CircleFragment[]>(
      (acc, circle) => {
        const parent = this.parentOf(circle)
        if (!parent) return acc

        const hasLeader = this.childrenOf(circle.id).some(
          (child) =>
            this.isParentLink(child) && this.membersOf(child.id).length > 0
        )
        if (hasLeader) return acc

        acc.push(parent)

        if (this.isParentLink(circle)) {
          const grandParent = this.parentOf(parent)
          if (grandParent) acc.push(grandParent)
          leaderCircles.push(parent)
        }
        return acc
      },
      []
    )

    const invitedCircles = this.circles.filter((circle) =>
      this.linksOf(circle.id).some((link) =>
        leaderCircles.some((c) => link.circleId === c.id)
      )
    )

    const result = [
      ...directMemberCircles,
      ...participantCircles,
      ...invitedCircles,
    ]
    this.participantCirclesCache.set(memberId, result)
    return result
  }

  // ---- Permissions ----

  // Whether a circle is led through parent-link sub-circles (representatives),
  // as opposed to its own direct members.
  hasRepresentatives(circleId: string): boolean {
    return this.representativesOf(circleId).length > 0
  }

  // Whether a member leads a circle (one of its leaders: representatives if any,
  // otherwise its direct members; plus the acting leader in a proposal draft).
  isCircleLeader(circleId: string, memberId?: string): boolean {
    if (!memberId) return false
    return this.getLeaders(circleId).some((p) => p.member.id === memberId)
  }

  // The circle whose leaders "own" a circle: its grandparent if the circle's
  // role is a parent link (representative), otherwise its direct parent.
  ownerCircleOf(circle: CircleFragment): CircleFragment | undefined {
    const role = this.roleById.get(circle.roleId)
    const parent = this.getCircle(circle.parentId || undefined)
    if (role?.parentLink && parent?.parentId) {
      return this.getCircle(parent.parentId)
    }
    return parent
  }

  // Whether a member owns a circle (leads its owner circle).
  isCircleOwner(circle: CircleFragment, memberId?: string): boolean {
    const ownerCircle = this.ownerCircleOf(circle)
    return !!ownerCircle && this.isCircleLeader(ownerCircle.id, memberId)
  }

  // What a member may edit on a circle, given the org governance mode and the
  // member's org-level standing. Single source of truth shared with the Hasura
  // permissions; the caller still gates the result with an `editable` flag for
  // read-only contexts (preview, share, in-memory draft). Takes the circle and
  // role explicitly so an archived circle (resolved outside the active index)
  // can still be evaluated.
  //
  // - Org owners may always edit everything, in any mode.
  // - Free: every member edits the whole chart.
  // - Agile: the circle's owner/leader edits it directly.
  // - Strict: structural edits go through proposals; only member assignment
  //   stays open, to the circle's lead (representatives, else the owner).
  getCirclePermissions(
    circle: CircleFragment,
    role: RoleSummaryFragment,
    memberId: string | undefined,
    isOrgMember: boolean,
    isOrgOwner: boolean
  ): CirclePermissions {
    if (!isOrgMember) return noCirclePermissions

    const isFree = this.governanceMode === Governance_Mode_Enum.Free
    const isStrict = this.governanceMode === Governance_Mode_Enum.Strict
    const isLeader = this.isCircleLeader(circle.id, memberId)
    const isOwner = this.isCircleOwner(circle, memberId)
    // Sub-circles can only be added under a real circle (not a single-member or
    // parent-link role).
    const subCircles = role.singleMember === false && role.parentLink === false

    // Structural edits: owner always, otherwise the relevant lead, and never
    // directly under strict governance (changes go through proposals).
    const canEditCircle = isOrgOwner || (!isStrict && (isFree || isOwner))
    const canEditRole = role.base ? isOrgOwner : canEditCircle
    const canEditSubCircles =
      subCircles && (isOrgOwner || (!isStrict && (isFree || isLeader)))
    const canEditSubCirclesParentLinks = subCircles && canEditCircle

    // Member assignment is operational: the circle's lead keeps it in every
    // mode (representatives if any, otherwise the owner). Org owner always.
    const canEditMembers =
      isOrgOwner ||
      isFree ||
      (this.hasRepresentatives(circle.id) ? isLeader : isOwner)

    return {
      canEditCircle,
      canEditRole,
      canEditMembers,
      canEditSubCircles,
      canEditSubCirclesParentLinks,
    }
  }

  // Permissions of a circle resolved by id, or undefined when the circle is
  // not indexed (archived circles are resolved outside the active index).
  private getCirclePermissionsById(
    circleId: string,
    memberId: string | undefined,
    isOrgMember: boolean,
    isOrgOwner: boolean
  ): CirclePermissions | undefined {
    const circle = this.getCircle(circleId)
    const role = circle && this.getRole(circle.roleId)
    if (!circle || !role) return undefined
    return this.getCirclePermissions(
      circle,
      role,
      memberId,
      isOrgMember,
      isOrgOwner
    )
  }

  // Whether a member may undo a logged org-chart change. Undoing replays the
  // inverse mutations with the member's own rights, so it needs the same
  // permission as the original edit (the Hasura permissions reject it
  // otherwise). Circle archives and creations are undone through the backend
  // routes, which run this same check on data including archived circles: when
  // the target is no longer indexed here, leave the decision to them.
  canCancelLog(
    display: LogDisplay,
    memberId: string | undefined,
    isOrgMember: boolean,
    isOrgOwner: boolean
  ): boolean {
    if (!isOrgMember) return false
    if (isOrgOwner) return true

    const permsOf = (circleId: string) =>
      this.getCirclePermissionsById(circleId, memberId, isOrgMember, isOrgOwner)

    switch (display.type) {
      case LogType.CircleMemberAdd:
      case LogType.CircleMemberRemove:
        return permsOf(display.id)?.canEditMembers ?? true

      case LogType.CircleLinkAdd:
      case LogType.CircleLinkRemove:
        // display.id is the host circle, which owns the link.
        return permsOf(display.id)?.canEditSubCircles ?? true

      case LogType.RoleCreate:
      case LogType.RoleUpdate:
      case LogType.RoleArchive: {
        // display.id is a role id. A base role is a shared definition, reserved
        // to org owners; a regular role belongs to a single circle.
        const role = this.getRole(display.id)
        if (role?.base) return false
        const circle = this.circles.find((c) => c.roleId === display.id)
        return circle ? !!permsOf(circle.id)?.canEditRole : true
      }

      default:
        // CircleCreate, CircleCopy, CircleMove, CircleArchive
        return permsOf(display.id)?.canEditCircle ?? true
    }
  }

  // Whether a member may edit at least one circle of the chart. Gates the
  // chart-wide edit affordances (drag & drop), which would otherwise be offered
  // to members whose every drop gets refused.
  canEditSomeCircle(
    memberId: string | undefined,
    isOrgMember: boolean,
    isOrgOwner: boolean
  ): boolean {
    if (!isOrgMember) return false
    if (isOrgOwner || this.governanceMode === Governance_Mode_Enum.Free) {
      return true
    }
    return this.circles.some((circle) => {
      const role = this.getRole(circle.roleId)
      if (!role) return false
      const perms = this.getCirclePermissions(
        circle,
        role,
        memberId,
        isOrgMember,
        isOrgOwner
      )
      return (
        perms.canEditCircle ||
        perms.canEditMembers ||
        perms.canEditSubCircles ||
        perms.canEditSubCirclesParentLinks
      )
    })
  }

  // Member ids included in a participants scope
  getScopeMemberIds(scope: ParticipantsScope): string[] {
    // Rows inserted without scope used to get the column default '[]'
    const memberIds = new Set(scope.members ?? [])

    for (const circle of scope.circles ?? []) {
      const participants = this.getParticipants(circle.id, !!circle.children)
      for (const participant of participants) {
        const memberId = participant.member.id
        if (circle.excludeMembers.includes(memberId)) continue
        memberIds.add(memberId)
      }
    }

    return [...memberIds]
  }

  // ---- Filters by member ----

  filterScopedEntities<Entity extends EntityWithScope>(
    data: Entity[],
    memberId?: string
  ): Entity[] {
    if (!memberId) return data

    const memberCircles = this.getParticipantCircles(memberId)
    const memberCirclesIds = new Set(memberCircles.map((c) => c.id))
    const memberParentCircleIds = new Set(
      memberCircles.flatMap((circle) => this.parentsOf(circle).map((c) => c.id))
    )

    return data.filter(
      ({ scope }) =>
        scope.members?.includes(memberId) ||
        scope.circles?.some(
          ({ id, children, excludeMembers }) =>
            !excludeMembers.includes(memberId) &&
            (memberCirclesIds.has(id) ||
              (children && memberParentCircleIds.has(id)))
        )
    )
  }

  filterThreads<Entity extends ThreadFragment>(
    threads: Entity[],
    memberId?: string
  ): Entity[] {
    if (!memberId) return threads

    const memberCirclesIds = new Set(
      this.getParticipantCircles(memberId).map((c) => c.id)
    )

    return threads.filter(
      ({ circleId, extra_members }) =>
        extra_members.some((em) => em.memberId === memberId) ||
        memberCirclesIds.has(circleId)
    )
  }
}
