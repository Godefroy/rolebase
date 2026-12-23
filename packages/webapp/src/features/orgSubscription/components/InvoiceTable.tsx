import {
  Button,
  HStack,
  Table,
  TableContainer,
  TableContainerProps,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from '@chakra-ui/react'
import { Invoice, InvoiceStatus } from '@rolebase/shared/model/subscription'
import {
  Row,
  SortingState,
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ChevronDownIcon,
  ChevronUpIcon,
  DownloadIcon,
  ExportIcon,
} from 'src/icons'
import useFormatDate from '../hooks/useFormatDate'
import { formatPrice } from '../utils/formatPrice'
import InvoiceStatusBadge from './InvoiceStatusBadge'

type InvoiceTableProps = {
  invoices: Invoice[]
} & TableContainerProps

export default function InvoiceTable({
  invoices,
  ...tableContainerProps
}: InvoiceTableProps) {
  const { t, i18n } = useTranslation()
  const formatDate = useFormatDate()
  const [sorting, setSorting] = useState<SortingState>([])
  const columnHelper = createColumnHelper<Invoice>()

  const sortDates = (
    row1: Row<Invoice>,
    row2: Row<Invoice>,
    columnId: string
  ) => {
    const invoice1 = row1.getValue(columnId) as Date
    const invoice2 = row2.getValue(columnId) as Date

    return invoice1.getTime() - invoice2.getTime()
  }

  const columns = useMemo(
    () => [
      columnHelper.accessor((row) => new Date(row.createdAt), {
        id: 'createdAt',
        header: () => t('SubscriptionTabs.invoiceTab.invoiceDate'),
        enableSorting: true,
        sortingFn: sortDates,
        cell: (info) => <Text>{formatDate(info.row.original.createdAt)}</Text>,
        footer: (props) => props.column.id,
      }),
      columnHelper.accessor('totalInCents', {
        header: () => t('SubscriptionTabs.invoiceTab.amount'),
        enableSorting: true,
        cell: (info) => (
          <Text>{formatPrice(info.getValue(), i18n.language)}</Text>
        ),
        footer: (props) => props.column.id,
      }),
      columnHelper.accessor('status', {
        header: () => t('SubscriptionTabs.invoiceTab.status'),
        enableSorting: true,
        cell: (info) => <InvoiceStatusBadge invoice={info.row.original} />,
        footer: (props) => props.column.id,
      }),
      columnHelper.accessor((row) => row, {
        id: 'actions',
        header: '',
        cell: (info) => {
          const invoice = info.getValue()
          const isPayable =
            invoice.status === InvoiceStatus.OPEN &&
            !invoice.paymentProcessing &&
            !!invoice.hostedUrl

          return (
            <HStack justifyContent="end">
              {isPayable && (
                <Button
                  as="a"
                  size="sm"
                  colorScheme="orange"
                  href={invoice.hostedUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  leftIcon={<ExportIcon size={16} />}
                >
                  {t('SubscriptionTabs.invoiceTab.pay')}
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                as={invoice.pdfUrl ? 'a' : undefined}
                isDisabled={!invoice.pdfUrl}
                href={invoice.pdfUrl ?? undefined}
                target="_blank"
                leftIcon={<DownloadIcon size={16} />}
              >
                {t('SubscriptionTabs.invoiceTab.download')}
              </Button>
            </HStack>
          )
        },
        enableSorting: false,
        footer: (props) => props.column.id,
      }),
    ],
    [t, i18n.language, formatDate]
  )

  const table = useReactTable<Invoice>({
    data: invoices,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    debugTable: import.meta.env.DEV,
  })
  return (
    <TableContainer {...tableContainerProps}>
      <Table size="sm">
        <Thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <Tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <Th
                    key={header.id}
                    colSpan={header.colSpan}
                    {...{
                      cursor: header.column.getCanSort() ? 'pointer' : '',
                      onClick: header.column.getToggleSortingHandler(),
                    }}
                  >
                    {header.isPlaceholder ? null : (
                      <HStack mr={header.column.getIsSorted() ? '0' : '3'}>
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {{
                          asc: <ChevronUpIcon size="1em" />,
                          desc: <ChevronDownIcon size="1em" />,
                        }[header.column.getIsSorted() as string] ?? null}
                      </HStack>
                    )}
                  </Th>
                )
              })}
            </Tr>
          ))}
        </Thead>
        <Tbody>
          {table.getRowModel().rows.map((row, i, rows) => {
            const isLast = i === rows.length - 1
            return (
              <Tr key={row.id}>
                {row.getVisibleCells().map((cell) => {
                  return (
                    <Td
                      key={cell.id}
                      py={3}
                      borderBottomWidth={isLast ? 0 : undefined}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </Td>
                  )
                })}
              </Tr>
            )
          })}
        </Tbody>
      </Table>
    </TableContainer>
  )
}
