import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { format } from 'date-fns';
import { Activity, ChevronDown } from 'lucide-react';

const ACTION_COLORS: Record<string, string> = {
  ORG_CREATED: 'bg-blue-100 text-blue-700',
  MEMBER_INVITED: 'bg-yellow-100 text-yellow-700',
  MEMBER_JOINED: 'bg-green-100 text-green-700',
  MEMBER_REMOVED: 'bg-red-100 text-red-700',
  ROLE_CHANGED: 'bg-purple-100 text-purple-700',
  API_KEY_REGENERATED: 'bg-orange-100 text-orange-700',
  INVITE_CANCELLED: 'bg-gray-100 text-gray-600',
};

interface LogEntry {
  id: string;
  action: string;
  description: string;
  first_name?: string;
  last_name?: string;
  user_email?: string;
  created_at: string;
}

export default function ActivityLog({ orgId }: { orgId: string }) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const LIMIT = 20;

  const fetchLogs = async (newOffset = 0) => {
    try {
      const res = await api.get(`/orgs/${orgId}/activity?limit=${LIMIT}&offset=${newOffset}`);
      const data = res.data.data;
      if (newOffset === 0) setLogs(data);
      else setLogs(prev => [...prev, ...data]);
      setHasMore(data.length === LIMIT);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(0); }, [orgId]);

  const loadMore = () => {
    const newOffset = offset + LIMIT;
    setOffset(newOffset);
    fetchLogs(newOffset);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Activity Log</h2>
        <p className="text-gray-500 text-sm mt-1">All actions within your organization</p>
      </div>

      {logs.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Activity className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No activity yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="divide-y divide-gray-50">
            {logs.map(log => (
              <div key={log.id} className="flex items-start gap-4 px-6 py-4">
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 text-xs font-semibold">
                    {log.first_name?.[0]}{log.last_name?.[0] || '?'}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ACTION_COLORS[log.action] || 'bg-gray-100 text-gray-600'}`}>
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    {log.user_email && (
                      <span className="text-xs text-gray-500">{log.user_email}</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 mt-1">{log.description}</p>
                </div>
                <p className="text-xs text-gray-400 flex-shrink-0">
                  {format(new Date(log.created_at), 'MMM d, h:mm a')}
                </p>
              </div>
            ))}
          </div>
          {hasMore && (
            <div className="px-6 py-4 border-t border-gray-100">
              <button onClick={loadMore} className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
                <ChevronDown className="w-4 h-4" /> Load more
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
