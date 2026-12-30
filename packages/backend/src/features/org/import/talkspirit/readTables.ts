import { TRPCError } from '@trpc/server'
import { ImportFile } from '../utils/Importer'
import { parseCsv } from './parseCsv'
import { isZip, readZip } from './readZip'
import {
  addTable,
  checkTables,
  expectedExport,
  getTableName,
  Tables,
} from './tables'

// Read the tables of the Excel and CSV exports of Talkspirit, from any mix of
// Excel files, zip archives of CSV files and CSV files
export async function readTables(files: ImportFile[]): Promise<Tables> {
  const tables: Tables = {}

  for (const file of files) {
    try {
      if (!isZip(file.data)) {
        readCsv(tables, file, true)
        continue
      }
      const entries = readZip(file.data)
      if (entries.some((entry) => entry.name === '[Content_Types].xml')) {
        await readWorkbook(tables, file)
      } else {
        readCsvArchive(tables, file.name, entries)
      }
    } catch (error) {
      if (error instanceof TRPCError) throw error
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Unreadable file "${file.name}". ${expectedExport}.`,
        cause: error,
      })
    }
  }

  if (!tables.circles || !tables.roles) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Missing circles and roles. ${expectedExport}.`,
    })
  }
  checkTables(tables)
  return tables
}

async function readWorkbook(tables: Tables, file: ImportFile) {
  // Loaded on demand, as few requests need it
  const xlsx = await import('xlsx')
  const workbook = xlsx.read(file.data, { cellDates: true })

  let found = false
  for (const sheetName of workbook.SheetNames) {
    const tableName = getTableName(sheetName)
    if (!tableName) continue
    found = true
    const cells = xlsx.utils.sheet_to_json<unknown[]>(
      workbook.Sheets[sheetName],
      { header: 1, defval: '', blankrows: false, UTC: true }
    )
    addTable(
      tables,
      tableName,
      cells.map((row) => row.map(formatCell))
    )
  }

  if (!found) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Unexpected sheets in "${file.name}": ${workbook.SheetNames.join(', ')}. ${expectedExport}.`,
    })
  }
}

// Give a cell the text it has in the CSV export
function formatCell(value: unknown): string {
  if (value === undefined || value === null) return ''
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return ''
    return value.toISOString().replace(/T00:00:00\.000Z$/, '')
  }
  return String(value)
}

function readCsvArchive(
  tables: Tables,
  archiveName: string,
  entries: ReturnType<typeof readZip>
) {
  let found = false
  for (const entry of entries) {
    // Skip folders, and the hidden files that macOS adds to archives
    const name = entry.name.split('/').pop() ?? ''
    if (!/^[^.].*\.csv$/i.test(name) || entry.name.startsWith('__MACOSX/')) {
      continue
    }
    found = readCsv(tables, { name, data: entry.read() }, false) || found
  }

  if (!found) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `No known table in "${archiveName}". ${expectedExport}.`,
    })
  }
}

// Returns false when the file is not a table and can be skipped
function readCsv(tables: Tables, file: ImportFile, required: boolean): boolean {
  const tableName = getTableName(file.name)
  if (!tableName) {
    if (!required) return false
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Unexpected file "${file.name}". ${expectedExport}.`,
    })
  }
  addTable(tables, tableName, parseCsv(file.data.toString('utf8')))
  return true
}
