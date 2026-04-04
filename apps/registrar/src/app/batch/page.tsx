/**
 * Batch Issue Page
 *
 * CSV upload and batch credential issuance for registrar dashboard
 */

'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button, Card, Badge } from '@dacs/ui';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@dacs/ui';
import { createApiClient, type BatchIssueRequest, type BatchIssueResponse, type BatchProgressResponse } from '@dacs/api-client';
import { toast } from 'sonner';
import { Cloud, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { PageHeader } from '../../components/page-header';

const getToken = () => localStorage.getItem('auth_token') || 'demo-token';
const apiClient = createApiClient('http://localhost:3001', getToken);

interface CsvRow {
  recipientName: string;
  recipientEmail: string;
  type: 'CERTIFICATE' | 'BADGE';
  title: string;
  program?: string;
}

const steps = [
  { num: 1, label: 'Upload CSV', subtitle: 'Select your file' },
  { num: 2, label: 'Preview', subtitle: 'Review records' },
  { num: 3, label: 'Processing', subtitle: 'Issuing credentials' },
  { num: 4, label: 'Complete', subtitle: 'All done' },
];

export default function BatchIssuePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [csvData, setCsvData] = useState<CsvRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchIssueResponse | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchProgressResponse | null>(null);
  const [statusInterval, setStatusInterval] = useState<NodeJS.Timeout | null>(null);

  const parseCsv = (content: string): CsvRow[] => {
    const lines = content.trim().split('\n');
    const data: CsvRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim());
      if (values.length < 4) continue;
      data.push({
        recipientName: values[0],
        recipientEmail: values[1],
        type: values[2].toUpperCase() as 'CERTIFICATE' | 'BADGE',
        title: values[3],
        program: values[4] || undefined,
      });
    }
    return data;
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const data = parseCsv(content);
      setCsvData(data);
      toast.success(`Loaded ${data.length} records from CSV`);
    };
    reader.readAsText(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
  });

  const handleContinue = () => {
    if (currentStep === 1 && csvData.length > 0) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      submitBatch();
    }
  };

  const submitBatch = async () => {
    if (csvData.length === 0) return;
    setIsProcessing(true);
    setCurrentStep(3);

    try {
      const request: BatchIssueRequest = { credentials: csvData };
      const result = await apiClient.issueBatch(request);
      setBatchResult(result);

      const interval = setInterval(async () => {
        try {
          const progress = await apiClient.getBatchProgress(result.batch_id);
          setBatchProgress(progress);
          if (progress.status === 'COMPLETED' || progress.status === 'FAILED') {
            clearInterval(interval);
            setIsProcessing(false);
            setCurrentStep(4);
            toast.success('Batch processing completed!', {
              description: `Succeeded: ${progress.succeeded}, Failed: ${progress.failed}`,
            });
          }
        } catch (err) {
          console.error('Failed to get progress:', err);
        }
      }, 2000);
      setStatusInterval(interval);
    } catch (error) {
      toast.error('Failed to create batch', {
        description: (error as Error).message,
      });
      setIsProcessing(false);
      setCurrentStep(2);
    }
  };

  const resetAll = () => {
    setCsvData([]);
    setBatchResult(null);
    setBatchProgress(null);
    setCurrentStep(1);
    if (statusInterval) clearInterval(statusInterval);
  };

  return (
    <>
      <PageHeader title="Batch Issuance" />

      <div className="flex-1 p-6">
        <div className="flex flex-col items-center gap-6">
          {/* Stepper */}
          <div className="w-[640px] flex items-start">
            {steps.map((step, i) => (
              <div key={step.num} className="flex items-start flex-1">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      step.num < currentStep
                        ? 'bg-green-500 text-white'
                        : step.num === currentStep
                          ? 'bg-indigo-700 text-white'
                          : 'bg-white border-2 border-slate-200 text-slate-400'
                    }`}
                  >
                    {step.num < currentStep ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      step.num
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      step.num <= currentStep ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                  <span
                    className={`text-[11px] ${
                      step.num <= currentStep ? 'text-slate-400' : 'text-slate-300'
                    }`}
                  >
                    {step.subtitle}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className="flex-1 h-px bg-slate-200 mt-4 mx-3" />
                )}
              </div>
            ))}
          </div>

          {/* Card Content */}
          <Card className="w-[640px] rounded-xl overflow-hidden">
            {/* Card Header */}
            <div className="flex flex-col justify-center gap-1 px-6 h-16 border-b border-slate-100">
              <h3 className="text-[15px] font-semibold text-slate-900">Upload Credential CSV</h3>
              <p className="text-xs text-slate-400">
                Upload a CSV file with recipient and credential details.
              </p>
            </div>

            <div className="p-6 space-y-4">
              {/* Step 1: Upload */}
              {currentStep === 1 && (
                <>
                  <div
                    {...getRootProps()}
                    className={`flex flex-col items-center justify-center h-[180px] rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                      isDragActive
                        ? 'border-indigo-400 bg-indigo-50'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <input {...getInputProps()} />
                    <div className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-2">
                      <Cloud className="h-5 w-5 text-slate-400" />
                    </div>
                    {csvData.length > 0 ? (
                      <>
                        <p className="text-sm font-medium text-green-600">File loaded!</p>
                        <p className="text-xs text-slate-500">{csvData.length} records ready</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-slate-700">Drop your CSV here</p>
                        <p className="text-xs text-slate-400">
                          or browse to upload · Max 1,000 rows · 10MB
                        </p>
                      </>
                    )}
                  </div>

                  {/* Template Download */}
                  <div className="flex items-center gap-3 px-4 h-12 rounded-lg bg-slate-50 border border-slate-200">
                    <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700">Download CSV Template</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        recipientName, recipientEmail, type, title, program
                      </p>
                    </div>
                    <button className="px-3 h-7 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50">
                      Download
                    </button>
                  </div>
                </>
              )}

              {/* Step 2: Preview */}
              {currentStep === 2 && csvData.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-slate-900 mb-2">
                    Preview ({csvData.length} records)
                  </h4>
                  <div className="max-h-64 overflow-auto border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Program</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {csvData.slice(0, 10).map((row, i) => (
                          <TableRow key={i}>
                            <TableCell>{row.recipientName}</TableCell>
                            <TableCell>{row.recipientEmail}</TableCell>
                            <TableCell>{row.type}</TableCell>
                            <TableCell>{row.title}</TableCell>
                            <TableCell>{row.program || '-'}</TableCell>
                          </TableRow>
                        ))}
                        {csvData.length > 10 && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-slate-500">
                              ... and {csvData.length - 10} more rows
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Step 3: Processing */}
              {currentStep === 3 && (
                <div className="flex flex-col items-center py-8 gap-4">
                  <Loader2 className="h-8 w-8 text-indigo-700 animate-spin" />
                  <p className="text-sm font-medium text-slate-700">Processing credentials...</p>
                  {batchProgress && (
                    <div className="flex gap-4 text-sm">
                      <span>Total: {batchProgress.total}</span>
                      <span className="text-green-600">Succeeded: {batchProgress.succeeded}</span>
                      <span className="text-red-600">Failed: {batchProgress.failed}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Step 4: Complete */}
              {currentStep === 4 && (
                <div className="flex flex-col items-center py-8 gap-4">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <p className="text-sm font-medium text-slate-900">Batch Complete!</p>
                  {batchProgress && (
                    <div className="flex gap-4 text-sm">
                      <span>Total: {batchProgress.total}</span>
                      <span className="text-green-600">Succeeded: {batchProgress.succeeded}</span>
                      <span className="text-red-600">Failed: {batchProgress.failed}</span>
                    </div>
                  )}
                  {batchResult && (
                    <p className="text-xs text-slate-400">Batch ID: {batchResult.batch_id}</p>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end px-6 h-14 bg-slate-50 border-t border-slate-100">
              {currentStep === 4 ? (
                <Button variant="outline" size="sm" onClick={resetAll}>
                  Issue Another Batch
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleContinue}
                  disabled={
                    (currentStep === 1 && csvData.length === 0) ||
                    currentStep === 3
                  }
                >
                  {currentStep === 3 ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Continue →'
                  )}
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
