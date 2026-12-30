import { inflateRawSync } from 'zlib'

export interface ZipEntry {
  name: string
  read(): Buffer
}

// An export holds a few hundred kilobytes: anything much bigger is refused
// before being inflated
const MAX_ENTRY_SIZE = 50 * 1024 * 1024

const LOCAL_HEADER = 0x04034b50
const CENTRAL_HEADER = 0x02014b50
const END_OF_CENTRAL_DIRECTORY = 0x06054b50

// Excel files and the CSV export of Talkspirit are both zip archives
export function isZip(data: Buffer): boolean {
  return data.length >= 4 && data.readUInt32LE(0) === LOCAL_HEADER
}

// List the files of a zip archive. Throws when the archive can't be read.
export function readZip(data: Buffer): ZipEntry[] {
  // The end record is the last one, followed by an optional comment
  let end = data.length - 22
  const firstEnd = Math.max(0, end - 0xffff)
  while (
    end >= firstEnd &&
    data.readUInt32LE(end) !== END_OF_CENTRAL_DIRECTORY
  ) {
    end--
  }
  if (end < firstEnd) throw new Error('Invalid zip archive')

  const count = data.readUInt16LE(end + 10)
  let offset = data.readUInt32LE(end + 16)
  const entries: ZipEntry[] = []

  for (let i = 0; i < count; i++) {
    if (data.readUInt32LE(offset) !== CENTRAL_HEADER) {
      throw new Error('Invalid zip archive')
    }
    const method = data.readUInt16LE(offset + 10)
    const compressedSize = data.readUInt32LE(offset + 20)
    const size = data.readUInt32LE(offset + 24)
    const nameLength = data.readUInt16LE(offset + 28)
    const extraLength = data.readUInt16LE(offset + 30)
    const commentLength = data.readUInt16LE(offset + 32)
    const localOffset = data.readUInt32LE(offset + 42)
    const name = data.toString('utf8', offset + 46, offset + 46 + nameLength)
    offset += 46 + nameLength + extraLength + commentLength

    entries.push({
      name,
      read() {
        if (size > MAX_ENTRY_SIZE) throw new Error(`File too big: ${name}`)
        if (data.readUInt32LE(localOffset) !== LOCAL_HEADER) {
          throw new Error('Invalid zip archive')
        }
        const start =
          localOffset +
          30 +
          data.readUInt16LE(localOffset + 26) +
          data.readUInt16LE(localOffset + 28)
        const content = data.subarray(start, start + compressedSize)
        if (method === 0) return content
        if (method === 8) {
          return inflateRawSync(content, { maxOutputLength: MAX_ENTRY_SIZE })
        }
        throw new Error(`Unsupported compression: ${name}`)
      },
    })
  }

  return entries
}
