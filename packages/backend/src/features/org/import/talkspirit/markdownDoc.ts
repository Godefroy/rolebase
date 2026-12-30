import { jsonToMd } from '@rolebase/editor'

// Tiptap document node, serialized to markdown once built
export type Doc = Parameters<typeof jsonToMd>[0]

export function serialize(content: Doc[]): string {
  if (content.length === 0) return ''
  return jsonToMd({ type: 'doc', content }).trim()
}

export function createListItem(content: Doc[], checked?: boolean): Doc {
  // A list item always starts with a paragraph
  const itemContent =
    content[0]?.type === 'paragraph'
      ? content
      : [{ type: 'paragraph' }, ...content]
  return checked === undefined
    ? { type: 'listItem', content: itemContent }
    : { type: 'taskItem', attrs: { checked }, content: itemContent }
}

export function addLink(nodes: Doc[], href: string): Doc[] {
  return nodes.map((node) => ({
    ...node,
    marks: [...(node.marks ?? []), { type: 'link', attrs: { href } }],
  }))
}

export function createText(
  text: unknown,
  marks: Array<{ type: string }> = []
): Doc[] {
  if (typeof text !== 'string' || !text) return []
  return text
    .split('\n')
    .flatMap((line, i): Doc[] => [
      ...(i === 0 ? [] : [{ type: 'hardBreak' }]),
      ...(line ? [{ type: 'text', text: line, marks }] : []),
    ])
}
