/**
 * Credentials List Page
 *
 * Credentials list with TanStack Table, filtering, and pagination
 */

'use client';

import { useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
} from '@tanstack/react-table';
import { Button, Card, Badge } from '@dacs/ui';
import { Select } from '@dacs/ui';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@dacs/ui';
import Link from 'next/link';
import { Search, Download, Plus } from 'lucide-react';
import { PageHeader } from '../../components/page-header';

const mockCredentials = [
  { id: 'cred_001', recipientName: 'Ana Gutierrez', recipientEmail: 'ana@university.edu', type: 'CERTIFICATE' as const, title: 'B.Sc. Computer Science', status: 'ACTIVE' as const, claimed: true, issuedAt: '2025-03-28' },
  { id: 'cred_002', recipientName: 'Sofia Quispe', recipientEmail: 'sofia@university.edu', type: 'CERTIFICATE' as const, title: 'M.Sc. Data Science', status: 'REVOKED' as const, claimed: true, issuedAt: '2025-03-25' },
  { id: 'cred_003', recipientName: 'Luis Mamani', recipientEmail: 'luis@university.edu', type: 'BADGE' as const, title: 'Excellence in Research', status: 'ACTIVE' as const, claimed: false, issuedAt: '2025-03-27' },
];

type Credential = (typeof mockCredentials)[0];

const columnHelper = createColumnHelper<Credential>();

const columns = [
  columnHelper.accessor('recipientName', {
    header: 'Recipient',
    cell: (info) => (
      <div>
        <p className="font-medium text-slate-900 text-sm">{info.getValue()}</p>
        <p className="text-[11px] text-slate-400">{info.row.original.recipientEmail}</p>
      </div>
    ),
  }),
  columnHelper.accessor('title', {
    header: 'Title',
    cell: (info) => <span className="text-sm text-slate-600">{info.getValue()}</span>,
  }),
  columnHelper.accessor('type', {
    header: 'Type',
    cell: (info) => (
      <Badge variant={info.getValue() === 'CERTIFICATE' ? 'indigo' : 'purple'}>
        {info.getValue()}
      </Badge>
    ),
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: (info) => {
      const status = info.getValue();
      const variant =
        status === 'ACTIVE' ? 'success' : status === 'REVOKED' ? 'destructive' : 'warning';
      return <Badge variant={variant}>{status}</Badge>;
    },
  }),
  columnHelper.accessor('claimed', {
    header: 'Claimed',
    cell: (info) =>
      info.getValue() ? (
        <span className="text-sm text-green-600">✓ Yes</span>
      ) : (
        <span className="text-sm text-slate-400">Pending</span>
      ),
  }),
  columnHelper.accessor('issuedAt', {
    header: 'Issued',
    cell: (info) => <span className="text-sm text-slate-500">{info.getValue()}</span>,
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => (
      <div className="flex gap-2 justify-end">
        <Link
          href={`/credentials/${row.original.id}`}
          className="text-sm font-medium text-indigo-700 hover:underline"
        >
          View
        </Link>
        {row.original.status === 'ACTIVE' && (
          <button className="text-sm font-medium text-red-600 hover:underline">Revoke</button>
        )}
      </div>
    ),
  }),
];

export default function CredentialsListPage() {
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  const table = useReactTable({
    data: mockCredentials,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
  });

  const totalCount = mockCredentials.length;

  return (
    <>
      <PageHeader
        title="Credentials"
        actions={
          <>
            <Badge variant="secondary" className="text-xs">
              {totalCount}
            </Badge>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Link href="/issue">
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Issue
              </Button>
            </Link>
          </>
        }
      />

      <div className="flex-1 p-6">
        <Card className="rounded-xl overflow-hidden h-full flex flex-col">
          {/* Filter Row */}
          <div className="flex items-center gap-2.5 px-3 h-[52px] border-b border-slate-100">
            <div className="relative w-[280px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email or title..."
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-1"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-auto h-9 text-xs"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="REVOKED">Revoked</option>
              <option value="EXPIRED">Expired</option>
            </Select>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-auto h-9 text-xs"
            >
              <option value="">All Types</option>
              <option value="CERTIFICATE">Certificate</option>
              <option value="BADGE">Badge</option>
            </Select>
            <div className="flex-1" />
            <span className="text-[11px] text-slate-400">{totalCount} results</span>
          </div>

          {/* Table */}
          <div className="flex-1">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="bg-slate-50/80">
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-2.5">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center gap-2 px-5 h-12 border-t border-slate-100">
            <span className="text-[11px] text-slate-400 flex-1">
              Showing 1–{totalCount} of {totalCount}
            </span>
            <button
              className="px-3 h-[30px] text-xs text-slate-400 bg-white border border-slate-200 rounded-md"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              ← Prev
            </button>
            <button className="px-3 h-[30px] text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md">
              1
            </button>
            <button
              className="px-3 h-[30px] text-xs text-slate-700 bg-white border border-slate-200 rounded-md"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next →
            </button>
          </div>
        </Card>
      </div>
    </>
  );
}
