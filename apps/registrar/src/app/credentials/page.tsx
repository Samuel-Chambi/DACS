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
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@dacs/ui';
import { Badge } from '@dacs/ui';
import { Input } from '@dacs/ui';
import { Select } from '@dacs/ui';
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell 
} from '@dacs/ui';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, Eye, RotateCcw } from 'lucide-react';

// Mock data (replace with API call)
const mockCredentials = [
  { id: 'cred_001', recipientName: 'John Doe', recipientEmail: 'john@example.com', type: 'CERTIFICATE' as const, title: 'B.Sc. Computer Science', status: 'ACTIVE' as const, issuedAt: '2026-03-15', anchorTxHash: '0xabc123' },
  { id: 'cred_002', recipientName: 'Jane Smith', recipientEmail: 'jane@example.com', type: 'BADGE' as const, title: 'Data Science Certificate', status: 'ACTIVE' as const, issuedAt: '2026-03-10', anchorTxHash: '0xdef456' },
  { id: 'cred_003', recipientName: 'Bob Wilson', recipientEmail: 'bob@example.com', type: 'CERTIFICATE' as const, title: 'M.Sc. Mathematics', status: 'REVOKED' as const, issuedAt: '2026-02-20', anchorTxHash: '0xghi789' },
  { id: 'cred_004', recipientName: 'Alice Brown', recipientEmail: 'alice@example.com', type: 'CERTIFICATE' as const, title: 'B.A. History', status: 'ACTIVE' as const, issuedAt: '2026-01-25', anchorTxHash: '0xjkl012' },
  { id: 'cred_005', recipientName: 'Charlie Davis', recipientEmail: 'charlie@example.com', type: 'BADGE' as const, title: 'Python Programming', status: 'EXPIRED' as const, issuedAt: '2025-06-15', anchorTxHash: '0xmno345' },
];

type Credential = typeof mockCredentials[0];

const columnHelper = createColumnHelper<Credential>();

const columns = [
  columnHelper.accessor('recipientName', {
    header: 'Recipient',
    cell: info => <span className="font-medium">{info.getValue()}</span>,
  }),
  columnHelper.accessor('recipientEmail', {
    header: 'Email',
    cell: info => <span className="text-slate-500">{info.getValue()}</span>,
  }),
  columnHelper.accessor('type', {
    header: 'Type',
    cell: info => (
      <Badge variant={info.getValue() === 'CERTIFICATE' ? 'default' : 'secondary'}>
        {info.getValue()}
      </Badge>
    ),
  }),
  columnHelper.accessor('title', {
    header: 'Title',
    cell: info => info.getValue(),
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: info => {
      const status = info.getValue();
      const variant = status === 'ACTIVE' ? 'success' : status === 'REVOKED' ? 'destructive' : 'warning';
      return <Badge variant={variant}>{status}</Badge>;
    },
  }),
  columnHelper.accessor('issuedAt', {
    header: 'Issue Date',
    cell: info => info.getValue(),
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => (
      <div className="flex gap-2">
        <button className="p-1 hover:bg-slate-100 rounded" title="View">
          <Eye className="h-4 w-4 text-slate-600" />
        </button>
        <button className="p-1 hover:bg-slate-100 rounded" title="Revoke">
          <RotateCcw className="h-4 w-4 text-slate-600" />
        </button>
      </div>
    ),
  }),
];

export default function CredentialsListPage() {
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const table = useReactTable({
    data: mockCredentials,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
  });

  return (
    <div className="max-w-6xl mx-auto p-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Credentials</CardTitle>
              <CardDescription>
                View and manage issued credentials
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <a href="/issue" className="px-4 py-2 bg-slate-900 text-white rounded-md hover:bg-slate-800">
                Issue New
              </a>
              <a href="/batch" className="px-4 py-2 border border-slate-200 rounded-md hover:bg-slate-50">
                Batch Issue
              </a>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search credentials..."
                value={globalFilter}
                onChange={e => setGlobalFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-md"
              />
            </div>
            <Select 
              value={statusFilter} 
              onChange={e => setStatusFilter(e.target.value)}
              className="w-40"
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="REVOKED">Revoked</option>
              <option value="EXPIRED">Expired</option>
            </Select>
          </div>

          {/* Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map(headerGroup => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map(row => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map(cell => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-500">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}