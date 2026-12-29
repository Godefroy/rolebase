import { jsonToMd } from '@rolebase/editor'

type Doc = Parameters<typeof jsonToMd>[0]

// BlockNote document, as found in the JSON export of Talkspirit
interface Block {
  type?: string
  props?: Record<string, any>
  content?: unknown
  children?: Block[]
}

interface Inline {
  type?: string
  text?: string
  styles?: Record<string, unknown>
  href?: string
  content?: unknown
  props?: Record<string, any>
}

// Gives the current name and the URL of a mentioned circle or role
export type ResolveMention = (
  entityId: string
) => { name: string; url: string } | undefined

const listTypes: Record<string, string> = {
  bulletListItem: 'bulletList',
  numberedListItem: 'orderedList',
  checkListItem: 'taskList',
}

const markTypes: Record<string, string> = {
  bold: 'bold',
  italic: 'italic',
  strike: 'strike',
  code: 'code',
}

// Convert a stringified BlockNote document to markdown
export function blocksToMarkdown(
  value: unknown,
  resolveMention: ResolveMention
): string {
  return serialize(convertBlocks(parseBlocks(value), resolveMention))
}

// Convert a list of stringified BlockNote documents to a markdown list, with
// one item per document
export function blocksListToMarkdown(
  values: string[],
  resolveMention: ResolveMention
): string {
  const items = values.flatMap((value): Doc[] => {
    const nodes = convertBlocks(parseBlocks(value), resolveMention)
    if (nodes.length === 0) return []
    // A document that is already a list is merged in the main one
    if (nodes.length === 1 && nodes[0].type === 'bulletList') {
      return nodes[0].content ?? []
    }
    return [createListItem(nodes)]
  })
  if (items.length === 0) return ''
  return serialize([{ type: 'bulletList', content: items }])
}

function serialize(content: Doc[]): string {
  if (content.length === 0) return ''
  return jsonToMd({ type: 'doc', content }).trim()
}

// Values that are not BlockNote documents are kept as plain text
function parseBlocks(value: unknown): Block[] {
  if (value === undefined || value === null) return []
  if (Array.isArray(value)) {
    return value.every(isBlock)
      ? value
      : value.flatMap((v) => (isBlock(v) ? [v] : parseBlocks(v)))
  }
  if (typeof value === 'object') return []
  if (typeof value === 'string') {
    try {
      const data = JSON.parse(value)
      if (Array.isArray(data)) return data.filter(isBlock)
    } catch {
      // Plain text
    }
  }
  return [{ type: 'paragraph', content: String(value) }]
}

function isBlock(value: any): value is Block {
  return typeof value === 'object' && typeof value?.type === 'string'
}

function convertBlocks(blocks: Block[], resolveMention: ResolveMention): Doc[] {
  const nodes: Doc[] = []

  for (const block of blocks) {
    const inline = convertInline(block.content, resolveMention)
    const children = convertBlocks(block.children ?? [], resolveMention)
    const listType = block.type && listTypes[block.type]

    if (listType) {
      if (inline.length === 0 && children.length === 0) continue
      const item = createListItem(
        [{ type: 'paragraph', content: inline }, ...children],
        listType === 'taskList' ? !!block.props?.checked : undefined
      )
      // Group consecutive items in the same list
      const previous = nodes[nodes.length - 1]
      if (previous?.type === listType) {
        previous.content!.push(item)
      } else {
        nodes.push({ type: listType, content: [item] })
      }
      continue
    }

    if (inline.length !== 0) {
      if (block.type === 'heading') {
        const level = Math.min(Math.max(Number(block.props?.level) || 1, 1), 6)
        nodes.push({ type: 'heading', attrs: { level }, content: inline })
      } else if (block.type === 'quote') {
        nodes.push({
          type: 'blockquote',
          content: [{ type: 'paragraph', content: inline }],
        })
      } else {
        nodes.push({ type: 'paragraph', content: inline })
      }
    }
    nodes.push(...children)
  }

  return nodes
}

function createListItem(content: Doc[], checked?: boolean): Doc {
  // A list item always starts with a paragraph
  const itemContent =
    content[0]?.type === 'paragraph'
      ? content
      : [{ type: 'paragraph' }, ...content]
  return checked === undefined
    ? { type: 'listItem', content: itemContent }
    : { type: 'taskItem', attrs: { checked }, content: itemContent }
}

function convertInline(
  content: unknown,
  resolveMention: ResolveMention
): Doc[] {
  if (typeof content === 'string') return createText(content)
  if (!Array.isArray(content)) return []

  return content.flatMap((item: Inline): Doc[] => {
    if (item?.type === 'text') {
      const marks = Object.entries(markTypes)
        .filter(([style]) => item.styles?.[style])
        .map(([, type]) => ({ type }))
      return createText(item.text, marks)
    }

    if (item?.type === 'link') {
      const nodes = convertInline(item.content, resolveMention)
      return item.href && /^(https?:\/\/|mailto:)/i.test(item.href)
        ? addLink(nodes, item.href)
        : nodes
    }

    if (item?.type === 'mention') {
      const entity = resolveMention(String(item.props?.entityId))
      return entity
        ? addLink(createText(entity.name), entity.url)
        : // Unknown here (archived role, member...): keep its name
          createText(item.props?.userName)
    }

    return []
  })
}

function addLink(nodes: Doc[], href: string): Doc[] {
  return nodes.map((node) => ({
    ...node,
    marks: [...(node.marks ?? []), { type: 'link', attrs: { href } }],
  }))
}

function createText(text: unknown, marks: Array<{ type: string }> = []): Doc[] {
  if (typeof text !== 'string' || !text) return []
  return text
    .split('\n')
    .flatMap((line, i): Doc[] => [
      ...(i === 0 ? [] : [{ type: 'hardBreak' }]),
      ...(line ? [{ type: 'text', text: line, marks }] : []),
    ])
}
