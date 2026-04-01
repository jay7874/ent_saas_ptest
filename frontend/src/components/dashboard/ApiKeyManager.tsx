import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Key, Copy, Eye, EyeOff } from 'lucide-react';

interface OrgData {
  api_key: string;
}

export default function ApiKeyManager({ orgId }: { orgId: string }) {
  const { user } = useAuth();
  const [org, setOrg] = useState<OrgData | null>(null);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);
  // const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    api.get(`/orgs/${orgId}`).then(res => setOrg(res.data.data.org)).finally(() => setLoading(false));
  }, [orgId]);

  const copy = () => {
    if (org?.api_key) {
      navigator.clipboard.writeText(org.api_key);
      toast.success('API key copied!');
    }
  };

  /*
  const regenerate = async () => {
    if (!confirm('Regenerate API key? The old key will stop working immediately.')) return;
    setRegenerating(true);
    try {
      const res = await api.post(`/orgs/${orgId}/api-key/regenerate`);
      setOrg(prev => prev ? ({ ...prev, api_key: res.data.data.apiKey }) : null);
      toast.success('API key regenerated');
    } catch (err) {
      toast.error('Failed to regenerate');
    } finally {
      setRegenerating(false);
    }
  };
  */

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  const masked = org?.api_key ? org.api_key.slice(0, 8) + '••••••••-••••-••••-••••-••••••••' + org.api_key.slice(-4) : '';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">API Key</h2>
        <p className="text-gray-500 text-sm mt-1">Use this key to track API usage</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <Key className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Your API Key</p>
            <p className="text-xs text-gray-400">Keep this secret</p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 flex items-center gap-3">
          <code className="flex-1 text-sm font-mono text-gray-700 truncate">
            {visible ? org?.api_key : masked}
          </code>
          <button onClick={() => setVisible(!visible)} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button onClick={copy} className="text-gray-400 hover:text-blue-600 flex-shrink-0">
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
