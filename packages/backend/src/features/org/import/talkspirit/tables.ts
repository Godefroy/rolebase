import { TRPCError } from '@trpc/server'

// Tables of the structure exports of Talkspirit, for the whole organization.
// The Excel export has one sheet per table, the CSV export one file per table.
// Checklists and metrics come in their own Excel export.
// Each table is listed with the columns the import can't do without.
const requiredColumns = {
  circles: ['circle_id', 'circle_name', 'parent_circle_id'],
  roles: ['circle_id', 'role_id', 'role_name'],
  assignments: ['member_id', 'member_display_name', 'circle_id', 'role_id'],
  policies: ['circle_id', 'role_id', 'policy'],
  checklists: ['circle_id', 'role_id', 'title'],
  metrics: ['circle_id', 'role_id', 'title'],
  // Not imported
  documents: [],
}

export type TableName = keyof typeof requiredColumns

// Cell values by column name. Every value is a string, whatever the format of
// the file: dates as "2026-01-31", booleans as "true" or "false".
export type Row = Record<string, string>

export type Tables = Partial<Record<TableName, Row[]>>

export const expectedExport =
  'Expected the Excel or CSV export of the structure of Talkspirit (circles, ' +
  'roles and their holders)'

// Table of a sheet or a CSV file, from its name
export function getTableName(name: string): TableName | undefined {
  const tableName = name
    .trim()
    .toLowerCase()
    // "circles.csv", and "circles (1).csv" when downloaded twice
    .replace(/\.csv$/, '')
    .replace(/ \(\d+\)$/, '')
  return tableName in requiredColumns ? (tableName as TableName) : undefined
}

// Add a table from its cells, where the first row holds the columns names
export function addTable(tables: Tables, name: TableName, cells: string[][]) {
  if (tables[name]) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Table "${name}" is in several files`,
    })
  }

  const columns = (cells[0] ?? []).map((column) => column.trim())
  const missingColumns = requiredColumns[name].filter(
    (column) => !columns.includes(column)
  )
  if (missingColumns.length !== 0) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Missing columns in table "${name}": ${missingColumns.join(', ')}. ${expectedExport}.`,
    })
  }

  tables[name] = cells
    .slice(1)
    .filter((values) => values.some((value) => value.trim() !== ''))
    .map((values) =>
      Object.fromEntries(
        columns.flatMap((column, i) =>
          column ? [[column, values[i] ?? '']] : []
        )
      )
    )
}

// Circle at the top of the org chart, named after the organization
export function getRootCircle(tables: Tables): Row {
  const roots = (tables.circles ?? []).filter((row) => !row.parent_circle_id)
  if (roots.length !== 1) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Expected one circle without parent, found ${roots.length}`,
    })
  }
  return roots[0]
}

// Check the org chart before the import starts, so that an unexpected file
// never leaves a partially imported organization
export function checkTables(tables: Tables) {
  const circles = tables.circles ?? []
  const roles = tables.roles ?? []
  if (circles.length === 0) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Missing circles. ${expectedExport}.`,
    })
  }

  const fail = (table: TableName, i: number, reason: string) => {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      // The first row holds the columns names
      message: `Unexpected row ${i + 2} in table "${table}": ${reason}`,
    })
  }

  const parents = new Map<string, string>() // <circle id> => parent circle id
  circles.forEach((row, i) => {
    if (!row.circle_id || !row.circle_name.trim()) {
      fail('circles', i, 'missing id or name')
    }
    if (parents.has(row.circle_id)) fail('circles', i, 'duplicate id')
    parents.set(row.circle_id, row.parent_circle_id)
  })

  const rootId = getRootCircle(tables).circle_id
  circles.forEach((row, i) => {
    // Every circle leads to the root circle
    let circleId = row.circle_id
    for (let depth = 0; circleId !== rootId; depth++) {
      const parentId = parents.get(circleId)
      if (!parentId || depth > circles.length) {
        fail('circles', i, 'unknown parent circle')
        return
      }
      circleId = parentId
    }
  })

  const rolesIds = new Set<string>()
  roles.forEach((row, i) => {
    if (!row.role_id || !row.role_name.trim()) {
      fail('roles', i, 'missing id or name')
    }
    if (rolesIds.has(row.role_id)) fail('roles', i, 'duplicate id')
    if (!parents.has(row.circle_id)) fail('roles', i, 'unknown circle')
    rolesIds.add(row.role_id)
  })
}
