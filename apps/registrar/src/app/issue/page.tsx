/**
 * Issue Credential Form Page
 *
 * Single credential issuance form for registrar dashboard
 */

'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card } from '@dacs/ui';
import { Input } from '@dacs/ui';
import { Label } from '@dacs/ui';
import { createApiClient, type IssueCredentialRequest, type IssueCredentialResponse } from '@dacs/api-client';
import { toast } from 'sonner';
import { Info, GraduationCap, Award } from 'lucide-react';
import { PageHeader } from '../../components/page-header';

const credentialSchema = z.object({
  recipientName: z.string().min(1, 'Recipient name is required'),
  recipientEmail: z.string().email('Valid email is required'),
  type: z.enum(['CERTIFICATE', 'BADGE']),
  title: z.string().min(1, 'Credential title is required'),
  program: z.string().optional(),
  issueDate: z.string().optional(),
});

type CredentialFormData = z.infer<typeof credentialSchema>;

const getToken = () => localStorage.getItem('auth_token') || 'demo-token';
const apiClient = createApiClient('http://localhost:3001', getToken);

export default function IssueCredentialPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<IssueCredentialResponse | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CredentialFormData>({
    resolver: zodResolver(credentialSchema),
    defaultValues: { type: 'CERTIFICATE' },
  });

  const selectedType = watch('type');

  const onSubmit = async (data: CredentialFormData) => {
    setIsSubmitting(true);
    setResult(null);

    try {
      const response = await apiClient.issueCredential(data);
      setResult(response);
      toast.success('Credential issued successfully!', {
        description: `Claim URL: ${response.claim_url}`,
      });
    } catch (error) {
      toast.error('Failed to issue credential', {
        description: (error as Error).message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/' },
          { label: 'Issue Credential' },
        ]}
      />

      <div className="flex-1 p-6">
        <div className="flex flex-col items-center gap-4">
          {/* Form Card */}
          <Card className="w-[640px] rounded-xl overflow-hidden">
            {/* Card Header */}
            <div className="flex flex-col justify-center gap-1 px-6 h-16 border-b border-slate-100">
              <h3 className="text-[15px] font-semibold text-slate-900">Credential Details</h3>
              <p className="text-xs text-slate-400">
                Fill in the recipient information and credential metadata.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="p-6 space-y-5">
                {/* Recipient Section */}
                <div className="space-y-3">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                    Recipient
                  </span>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="recipientName" className="text-sm font-medium text-slate-700">
                        Full Name *
                      </Label>
                      <Input
                        id="recipientName"
                        {...register('recipientName')}
                        placeholder="Ana Gutierrez"
                      />
                      {errors.recipientName && (
                        <p className="text-xs text-red-500">{errors.recipientName.message}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="recipientEmail" className="text-sm font-medium text-slate-700">
                        Email Address *
                      </Label>
                      <Input
                        id="recipientEmail"
                        type="email"
                        {...register('recipientEmail')}
                        placeholder="ana@university.edu"
                      />
                      {errors.recipientEmail && (
                        <p className="text-xs text-red-500">{errors.recipientEmail.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-100" />

                {/* Credential Section */}
                <div className="space-y-3">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                    Credential
                  </span>

                  {/* Type Selector */}
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`flex items-center gap-3 px-4 h-16 rounded-xl cursor-pointer transition-colors ${
                        selectedType === 'CERTIFICATE'
                          ? 'bg-indigo-50 border-2 border-indigo-700'
                          : 'bg-white border-2 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        value="CERTIFICATE"
                        {...register('type')}
                        className="sr-only"
                      />
                      <GraduationCap className={`h-6 w-6 ${selectedType === 'CERTIFICATE' ? 'text-indigo-700' : 'text-slate-400'}`} />
                      <div>
                        <p className={`text-sm font-semibold ${selectedType === 'CERTIFICATE' ? 'text-indigo-700' : 'text-slate-900'}`}>
                          CERTIFICATE
                        </p>
                        <p className="text-[11px] text-slate-400">Degree or diploma</p>
                      </div>
                    </label>
                    <label
                      className={`flex items-center gap-3 px-4 h-16 rounded-xl cursor-pointer transition-colors ${
                        selectedType === 'BADGE'
                          ? 'bg-indigo-50 border-2 border-indigo-700'
                          : 'bg-white border-2 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        value="BADGE"
                        {...register('type')}
                        className="sr-only"
                      />
                      <Award className={`h-6 w-6 ${selectedType === 'BADGE' ? 'text-indigo-700' : 'text-slate-400'}`} />
                      <div>
                        <p className={`text-sm font-semibold ${selectedType === 'BADGE' ? 'text-indigo-700' : 'text-slate-900'}`}>
                          BADGE
                        </p>
                        <p className="text-[11px] text-slate-400">Achievement or award</p>
                      </div>
                    </label>
                  </div>

                  {/* Credential Title */}
                  <div className="space-y-1.5">
                    <Label htmlFor="title" className="text-sm font-medium text-slate-700">
                      Credential Title *
                    </Label>
                    <Input
                      id="title"
                      {...register('title')}
                      placeholder="B.Sc. Computer Science"
                    />
                    {errors.title && (
                      <p className="text-xs text-red-500">{errors.title.message}</p>
                    )}
                  </div>

                  {/* Program + Issue Date */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="program" className="text-sm font-medium text-slate-700">
                        Program / Department
                      </Label>
                      <Input
                        id="program"
                        {...register('program')}
                        placeholder="Faculty of Engineering"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="issueDate" className="text-sm font-medium text-slate-700">
                        Issue Date *
                      </Label>
                      <Input
                        id="issueDate"
                        type="date"
                        {...register('issueDate')}
                      />
                    </div>
                  </div>
                </div>

                {/* Success Result */}
                {result && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="font-semibold text-green-800">Credential Issued!</p>
                    <div className="mt-2 text-sm text-green-700 space-y-1">
                      <p>ID: {result.credential_id}</p>
                      <p>VC Hash: {result.vc_hash}</p>
                      <p>Anchor TX: {result.anchor_tx}</p>
                      <p className="break-all">
                        Claim URL:{' '}
                        <a href={result.claim_url} className="underline">
                          {result.claim_url}
                        </a>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center gap-3 px-6 h-[60px] bg-slate-50 border-t border-slate-100">
                <p className="text-[11px] text-slate-400 flex-1">
                  Credential will be signed with Ed25519 and anchored to Polygon.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => reset()}>
                  Clear
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isSubmitting ? 'Issuing...' : 'Issue Credential'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Info Box */}
          <div className="w-[640px] flex items-start gap-2.5 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
            <Info className="h-4 w-4 text-indigo-700 mt-0.5 shrink-0" />
            <p className="text-xs text-indigo-900">
              The recipient will receive an email with a one-time claim link to add this credential
              to their DACS wallet.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
