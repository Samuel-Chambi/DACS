/**
 * Settings Page
 *
 * Registrar settings with tabbed sub-navigation
 */

'use client';

import { useState } from 'react';
import { Button, Card, Badge } from '@dacs/ui';
import { Input } from '@dacs/ui';
import { Label } from '@dacs/ui';
import { toast } from 'sonner';
import { Building2, KeyRound, Users, Bell, Copy, Check, RotateCcw, TriangleAlert } from 'lucide-react';
import { PageHeader } from '../../components/page-header';

const settingsTabs = [
  { id: 'institution', label: 'Institution', icon: Building2 },
  { id: 'signing-keys', label: 'Signing Keys', icon: KeyRound },
  { id: 'admin-users', label: 'Admin Users', icon: Users },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const signingKeys = [
  {
    id: 'key_2025_03',
    algorithm: 'Ed25519',
    created: '2025-03-01',
    fingerprint: 'SHA256:ab12cd34ef56',
    status: 'ACTIVE' as const,
  },
  {
    id: 'key_2024_09',
    algorithm: 'Ed25519',
    created: '2024-09-01',
    fingerprint: 'SHA256:gh78ij90kl12',
    status: 'PREVIOUS' as const,
  },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('institution');
  const [institutionName, setInstitutionName] = useState('Universidad Mayor');
  const [emailDomain, setEmailDomain] = useState('university.edu');
  const [website, setWebsite] = useState('https://university.edu');
  const [did] = useState('did:polygon:0x1a2b45df9d8b9c0d1e2f3a4b5c6d');
  const [copied, setCopied] = useState(false);

  const handleSave = () => {
    toast.success('Settings saved successfully');
  };

  const handleCopyDid = () => {
    navigator.clipboard.writeText(did);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('DID copied to clipboard');
  };

  return (
    <>
      <PageHeader title="Settings" />

      <div className="flex-1 flex">
        {/* Settings Sub-sidebar */}
        <div className="w-[200px] bg-white border-r border-slate-100 p-3 space-y-0.5 shrink-0">
          {settingsTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2 px-3 h-9 rounded-lg text-sm transition-colors text-left ${
                  activeTab === tab.id
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Settings Content */}
        <div className="flex-1 p-6 space-y-5">
          {/* Institution Tab */}
          {activeTab === 'institution' && (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">Institution Profile</h3>
                <p className="text-xs text-slate-400">
                  Information about your institution and its decentralized identity.
                </p>
              </div>

              <Card className="rounded-xl overflow-hidden">
                <div className="p-5 space-y-4">
                  {/* Institution Name */}
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">Institution Name</Label>
                    <Input
                      value={institutionName}
                      onChange={(e) => setInstitutionName(e.target.value)}
                    />
                  </div>

                  {/* Email Domain + Website */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Email Domain</Label>
                      <Input
                        value={emailDomain}
                        onChange={(e) => setEmailDomain(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Website</Label>
                      <Input
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* DID */}
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">
                      Decentralized Identifier (DID)
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        value={did}
                        readOnly
                        className="bg-slate-50 font-mono text-sm flex-1"
                      />
                      <button
                        onClick={handleCopyDid}
                        className="w-16 h-10 flex items-center justify-center border border-slate-200 rounded-lg bg-white hover:bg-slate-50"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-slate-500" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end px-5 h-[52px] bg-slate-50 border-t border-slate-100">
                  <Button size="sm" onClick={handleSave}>
                    Save Changes
                  </Button>
                </div>
              </Card>
            </>
          )}

          {/* Signing Keys Tab */}
          {activeTab === 'signing-keys' && (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">Signing Keys</h3>
                <p className="text-xs text-slate-400">
                  Manage the cryptographic keys used to sign credentials.
                </p>
              </div>

              <Card className="rounded-xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center px-5 h-[52px] border-b border-slate-100">
                  <span className="text-sm font-semibold text-slate-900 flex-1">Signing Keys</span>
                  <Button size="sm">
                    <RotateCcw className="h-4 w-4 mr-1.5" />
                    Rotate Key
                  </Button>
                </div>

                {/* Key Rows */}
                {signingKeys.map((key) => (
                  <div
                    key={key.id}
                    className="flex items-center gap-3 px-5 h-[60px] border-b border-slate-50"
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center">
                      <KeyRound className="h-4 w-4 text-slate-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-semibold ${key.status === 'ACTIVE' ? 'text-slate-900' : 'text-slate-500'}`}>
                          {key.id}
                        </span>
                        <Badge variant={key.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-[10px]">
                          {key.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {key.algorithm} · Created {key.created} · {key.fingerprint}
                      </p>
                    </div>
                    {key.status === 'ACTIVE' && (
                      <button className="text-xs font-medium text-amber-600 hover:underline">
                        Rotate
                      </button>
                    )}
                  </div>
                ))}
              </Card>

              {/* Warning Box */}
              <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <TriangleAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  Rotating a key does not invalidate existing credentials — they remain verifiable
                  with the retired key's public key on-chain.
                </p>
              </div>
            </>
          )}

          {/* Admin Users Tab */}
          {activeTab === 'admin-users' && (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">Admin Users</h3>
                <p className="text-xs text-slate-400">
                  Manage users with access to this registrar dashboard.
                </p>
              </div>
              <Card className="rounded-xl p-8 flex items-center justify-center">
                <p className="text-sm text-slate-400">Coming soon</p>
              </Card>
            </>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">Notifications</h3>
                <p className="text-xs text-slate-400">
                  Configure email and system notifications.
                </p>
              </div>
              <Card className="rounded-xl p-8 flex items-center justify-center">
                <p className="text-sm text-slate-400">Coming soon</p>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}
