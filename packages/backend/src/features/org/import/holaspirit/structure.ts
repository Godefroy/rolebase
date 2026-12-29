import { TRPCError } from '@trpc/server'

// "structure-export.json" file, exported from the architect mode of Talkspirit
// (formerly Holaspirit). It holds the org chart only: no members, no
// assignments.
export interface HolaspiritStructure {
  root: HolaspiritNode
}

export interface HolaspiritNode {
  type: 'CIRCLE' | 'ROLE'
  id: string
  name: string
  // Rich texts are stringified BlockNote documents
  purpose?: string
  accountabilities?: string[]
  domains?: string[]
  customFields?: HolaspiritCustomField[]
  children?: HolaspiritNode[]
}

export interface HolaspiritCustomField {
  key: string
  value: unknown
}

// The format is detected from the content, as uploaded files have no extension.
// Returns undefined when the file is not JSON.
export function parseHolaspiritStructure(
  fileData: Buffer
): HolaspiritStructure | undefined {
  const text = fileData.toString('utf8').replace(/^\uFEFF/, '')
  if (!/^\s*[{[]/.test(text)) return

  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid JSON file' })
  }

  // Check everything before the import starts, so that an unexpected file never
  // leaves a partially imported organization
  assertNode(data?.root, 'root')
  return data
}

function assertNode(node: any, path: string): asserts node is HolaspiritNode {
  const isValid =
    node &&
    (node.type === 'CIRCLE' || node.type === 'ROLE') &&
    isFilledString(node.id) &&
    isFilledString(node.name) &&
    isOptional(node.purpose, (v) => typeof v === 'string') &&
    isOptional(node.accountabilities, isStringArray) &&
    isOptional(node.domains, isStringArray) &&
    isOptional(
      node.customFields,
      (v) => Array.isArray(v) && v.every((f) => isFilledString(f?.key))
    ) &&
    isOptional(node.children, Array.isArray)

  if (!isValid) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Unexpected JSON structure at ${path}`,
    })
  }

  node.children?.forEach((child: any, i: number) =>
    assertNode(child, `${path}.children[${i}]`)
  )
}

function isFilledString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string')
}

function isOptional(value: unknown, check: (value: any) => boolean): boolean {
  return value === undefined || value === null || check(value)
}
