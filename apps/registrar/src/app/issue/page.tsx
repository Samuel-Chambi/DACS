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
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@dacs/ui';
import { Input } from '@dacs/ui';
import { Label } from '@dacs/ui';
import { Select } from '@dacs/ui';
import { Badge } from '@dacs/ui';
import { createApiClient, type IssueCredentialRequest, type IssueCredentialResponse } from '@dacs/api-client';
import { toast } from 'sonner';

// Form validation schema
const credentialSchema = z.object({
  recipientName: z.string().min(1, 'Recipient name is required'),
  recipientEmail: z.string().email('Valid email is required'),
  type: z.enum(['CERTIFICATE', 'BADGE']),
  title: z.string().min(1, 'Credential title is required'),
  program: z.string().optional(),
});

type CredentialFormData = z.infer<typeof credentialSchema>;

// Mock token for demo (in production, get from auth context)
const getToken = () => localStorage.getItem('auth_token') || 'demo-token';

const apiClient = createApiClient('http://localhost:3001', getToken);

export default function IssueCredentialPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<IssueCredentialResponse | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CredentialFormData>({
    resolver: zodResolver(credentialSchema),
  });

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
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Issue Credential</CardTitle>
              <CardDescription>
                Issue a new verifiable credential to a recipient
              </CardDescription>
            </div>
            <Badge variant="secondary">Single Issue</Badge>
          </div>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            {/* Recipient Name */}
            <div className="space-y-2">
              <Label htmlFor="recipientName">Recipient Name *</Label>
              <Input
                id="recipientName"
                {...register('recipientName')}
                placeholder="John Doe"
                error={errors.recipientName?.message}
              />
              {errors.recipientName && (
                <p className="text-sm text-red-500">{errors.recipientName.message}</p>
              )}
            </div>

            {/* Recipient Email */}
            <div className="space-y-2">
              <Label htmlFor="recipientEmail">Recipient Email *</Label>
              <Input
                id="recipientEmail"
                type="email"
                {...register('recipientEmail')}
                placeholder="john@example.com"
                error={errors.recipientEmail?.message}
              />
              {errors.recipientEmail && (
                <p className="text-sm text-red-500">{errors.recipientEmail.message}</p>
              )}
            </div>

            {/* Credential Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Credential Type *</Label>
              <Select {...register('type')}>
                <option value="CERTIFICATE">Certificate</option>
                <option value="BADGE">Badge</option>
              </Select>
              {errors.type && (
                <p className="text-sm text-red-500">{errors.type.message}</p>
              )}
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Credential Title *</Label>
              <Input
                id="title"
                {...register('title')}
                placeholder="Bachelor of Science in Computer Science"
                error={errors.title?.message}
              />
              {errors.title && (
                <p className="text-sm text-red-500">{errors.title.message}</p>
              )}
            </div>

            {/* Program (Optional) */}
            <div className="space-y-2">
              <Label htmlFor="program">Program (Optional)</Label>
              <Input
                id="program"
                {...register('program')}
                placeholder="Computer Science"
              />
            </div>

            {/* Result Display */}
            {result && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="font-semibold text-green-800">Credential Issued!</p>
                <div className="mt-2 text-sm text-green-700 space-y-1">
                  <p>ID: {result.credential_id}</p>
                  <p>VC Hash: {result.vc_hash}</p>
                  <p>Anchor TX: {result.anchor_tx}</p>
                  <p className="break-all">
                    Claim URL: <a href={result.claim_url} className="underline">{result.claim_url}</a>
                  </p>
                </div>
              </div>
            )}
          </CardContent>

          <CardFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Issuing...' : 'Issue Credential'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}