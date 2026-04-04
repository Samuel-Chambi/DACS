/**
 * Dashboard Page
 *
 * Main dashboard showing statistics, recent credentials, and batch jobs
 */

'use client';

import { useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Button, Card, CardHeader, CardTitle, CardContent } from '@dacs/ui';
import { Badge } from '@dacs/ui';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@dacs/ui';
import Link from 'next/link';
import { Download, Plus, CirclePlus, Upload, KeyRound } from 'lucide-react';
import { PageHeader } from '../components/page-header';

const stats = [
  { label: 'Total Issued', value: '1,284', subtext: '+12 this week', color: 'text-indigo-700' },
  { label: 'Active', value: '1,201', subtext: '93.5% of total', color: 'text-green-600' },
  { label: 'Revoked', value: '48', subtext: '3.7% of total', color: 'text-red-600' },
  { label: 'Pending Jobs', value: '3', subtext: '2 batch, 1 retry', color: 'text-amber-600' },
];

const recentCredentials = [
  { id: 'cred_001', recipientName: 'Ana Gutierrez', recipientEmail: 'ana@university.edu', type: 'CERTIFICATE' as const, title: 'B.Sc. Computer Science', status: 'ACTIVE' as const, issuedAt: '2025-03-28' },
  { id: 'cred_002', recipientName: 'Luis Mamani', recipientEmail: 'luis@university.edu', type: 'BADGE' as const, title: 'Excellence in Research', status: 'ACTIVE' as const, issuedAt: '2025-03-27' },
  { id: 'cred_003', recipientName: 'Sofia Quispe', recipientEmail: 'sofia@university.edu', type: 'CERTIFICATE' as const, title: 'M.Sc. Data Science', status: 'REVOKED' as const, issuedAt: '2025-03-25' },
  { id: 'cred_004', recipientName: 'Carlos Vargas', recipientEmail: 'carlos@university.edu', type: 'CERTIFICATE' as const, title: 'B.Eng. Civil Engineering', status: 'ACTIVE' as const, issuedAt: '2025-03-24' },
  { id: 'cred_005', recipientName: 'Maria Lopez', recipientEmail: 'maria@university.edu', type: 'BADGE' as const, title: "Dean's List 2025", status: 'ACTIVE' as const, issuedAt: '2025-03-22' },
];

type Credential = (typeof recentCredentials)[0];

const columnHelper = createColumnHelper<Credential>();

const columns = [
  columnHelper.accessor('recipientName', {
    header: 'Recipient',
    cell: (info) => (
      <div>
        <p className="font-medium text-slate-900">{info.getValue()}</p>
        <p className="text-xs text-slate-400">{info.row.original.recipientEmail}</p>
      </div>
    ),
  }),
  columnHelper.accessor('title', {
    header: 'Title',
    cell: (info) => <span className="text-slate-600">{info.getValue()}</span>,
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
      const variant = status === 'ACTIVE' ? 'success' : status === 'REVOKED' ? 'destructive' : 'warning';
      return <Badge variant={variant}>{status}</Badge>;
    },
  }),
  columnHelper.accessor('issuedAt', {
    header: 'Issued',
    cell: (info) => <span className="text-slate-500 text-sm">{info.getValue()}</span>,
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => (
      <Link
        href={`/credentials/${row.original.id}`}
        className="text-sm font-medium text-indigo-700 hover:underline"
      >
        View
      </Link>
    ),
  }),
];

const batchJobs = [
  { id: 'batch_001', name: 'Graduation Batch 2025', total: 450, status: 'COMPLETED' },
  { id: 'batch_002', name: 'Excellence Badges Q1', total: 120, status: 'PROCESSING' },
];

export default function DashboardPage() {
  const table = useReactTable({
    data: recentCredentials,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Academic year 2024–2025 · Semester 2"
        actions={
          <>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
            <Link href="/issue">
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Issue Credential
              </Button>
            </Link>
          </>
        }
      />

      <div className="flex-1 p-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <Card key={i}>
              <CardContent className="pt-5 pb-5">
                <p className="text-xs text-slate-500">{stat.label}</p>
                <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-slate-400 mt-1">{stat.subtext}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent Credentials Table */}
        <Card className="rounded-xl">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
            <span className="text-sm font-semibold text-slate-900">Recent Credentials</span>
            <Link href="/credentials" className="text-sm text-indigo-700 hover:underline">
              View all →
            </Link>
          </div>
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="bg-slate-50/80">
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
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
        </Card>

        {/* Bottom Row: Quick Actions and Batch Jobs */}
        <div className="flex gap-4">
          {/* Quick Actions */}
          <Card className="w-[280px] shrink-0 rounded-xl">
            <CardContent className="pt-5 space-y-2">
              <span className="text-sm font-semibold text-slate-900">Quick Actions</span>
              <Link
                href="/issue"
                className="flex items-center gap-2.5 px-3 h-10 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <CirclePlus className="h-4 w-4 text-indigo-700" />
                <span className="text-sm text-slate-700">Issue single credential</span>
              </Link>
              <Link
                href="/batch"
                className="flex items-center gap-2.5 px-3 h-10 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <Upload className="h-4 w-4 text-indigo-700" />
                <span className="text-sm text-slate-700">Upload CSV batch</span>
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-2.5 px-3 h-10 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <KeyRound className="h-4 w-4 text-slate-500" />
                <span className="text-sm text-slate-700">Rotate signing keys</span>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Batch Jobs */}
          <Card className="flex-1 rounded-xl">
            <CardContent className="pt-5 space-y-3">
              <span className="text-sm font-semibold text-slate-900">Recent Batch Jobs</span>
              {batchJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center gap-3 px-3.5 h-12 rounded-lg bg-slate-50 border border-slate-100"
                >
                  <span className="text-sm font-medium text-slate-900 flex-1">{job.name}</span>
                  <span className="text-xs text-slate-400">{job.total} creds</span>
                  <Badge variant={job.status === 'COMPLETED' ? 'success' : 'indigo'}>
                    {job.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
