/**
 * Batch Issue Page
 * 
 * CSV upload and batch credential issuance for registrar dashboard
 */

'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@dacs/ui';
import { Badge } from '@dacs/ui';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@dacs/ui';
import { createApiClient, type BatchIssueRequest, type BatchIssueResponse, type BatchProgressResponse } from '@dacs/api-client';
import { toast } from 'sonner';
import { Upload, FileText, CheckCircle, XCircle, Loader2 } from 'lucide-react';

// Mock token for demo
const getToken = () => localStorage.getItem('auth_token') || 'demo-token';
const apiClient = createApiClient('http://localhost:3001', getToken);

// CSV row interface
interface CsvRow {
  recipientName: string;
  recipientEmail: string;
  type: 'CERTIFICATE' | 'BADGE';
  title: string;
  program?: string;
}

type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export default function BatchIssuePage() {
  const [csvData, setCsvData] = useState<CsvRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchIssueResponse | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchProgressResponse | null>(null);
  const [statusInterval, setStatusInterval] = useState<NodeJS.Timeout | null>(null);

  // Parse CSV file
  const parseCsv = (content: string): CsvRow[] => {
    const lines = content.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    const data: CsvRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length < 4) continue;
      
      const row: CsvRow = {
        recipientName: values[0],
        recipientEmail: values[1],
        type: values[2].toUpperCase() as 'CERTIFICATE' | 'BADGE',
        title: values[3],
        program: values[4] || undefined,
      };
      data.push(row);
    }
    
    return data;
  };

  // Handle file drop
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

  // Submit batch
  const submitBatch = async () => {
    if (csvData.length === 0) return;
    
    setIsProcessing(true);
    
    try {
      const request: BatchIssueRequest = { credentials: csvData };
      const result = await apiClient.issueBatch(request);
      setBatchResult(result);
      
      // Poll for progress
      const interval = setInterval(async () => {
        try {
          const progress = await apiClient.getBatchProgress(result.batch_id);
          setBatchProgress(progress);
          
          if (progress.status === 'COMPLETED' || progress.status === 'FAILED') {
            clearInterval(interval);
            setIsProcessing(false);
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
    }
  };

  // Reset
  const reset = () => {
    setCsvData([]);
    setBatchResult(null);
    setBatchProgress(null);
    if (statusInterval) clearInterval(statusInterval);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Batch Issue Credentials</CardTitle>
              <CardDescription>
                Upload a CSV file to issue multiple credentials at once
              </CardDescription>
            </div>
            <Badge variant="secondary">Batch</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* File Upload */}
          {!batchResult && (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
              {csvData.length > 0 ? (
                <div>
                  <p className="font-medium text-green-600">File loaded!</p>
                  <p className="text-sm text-slate-500">{csvData.length} records ready</p>
                </div>
              ) : (
                <div>
                  <p className="font-medium">Drop a CSV file here</p>
                  <p className="text-sm text-slate-500">or click to select</p>
                  <p className="text-xs text-slate-400 mt-2">
                    Format: name, email, type, title, program
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Data Preview */}
          {csvData.length > 0 && !batchResult && (
            <div>
              <h3 className="font-medium mb-2">Preview ({csvData.length} records)</h3>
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

          {/* Progress */}
          {batchProgress && (
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">Progress</span>
                <Badge variant={batchProgress.status === 'COMPLETED' ? 'success' : 'secondary'}>
                  {batchProgress.status}
                </Badge>
              </div>
              <div className="flex gap-4 text-sm">
                <span>Total: {batchProgress.total}</span>
                <span className="text-green-600">Succeeded: {batchProgress.succeeded}</span>
                <span className="text-red-600">Failed: {batchProgress.failed}</span>
              </div>
            </div>
          )}

          {/* Result */}
          {batchResult && !batchProgress && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="font-medium">Batch Created!</span>
              </div>
              <p className="text-sm text-green-700 mt-1">
                Batch ID: {batchResult.batch_id} • Total: {batchResult.total}
              </p>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex gap-2">
          {!batchResult && csvData.length > 0 && (
            <Button onClick={submitBatch} disabled={isProcessing}>
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Submit Batch'
              )}
            </Button>
          )}
          {batchResult && (
            <Button variant="outline" onClick={reset}>
              Issue Another Batch
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}