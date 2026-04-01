import React, { useEffect, useState } from 'react';
import { Routes, Route, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/layout/Sidebar';
import UsageOverview from '../components/dashboard/UsageOverview';
import TeamManagement from '../components/team/TeamManagement';
import ActivityLog from '../components/dashboard/ActivityLog';
import ApiKeyManager from '../components/dashboard/ApiKeyManager';
import api from '../services/api';

export default function DashboardPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [orgName, setOrgName] = useState<string>('');
  const { user } = useAuth();

  useEffect(() => {
    if (orgId) {
      api.get(`/orgs/${orgId}`).then(res => {
        setOrgName(res.data.data.org.name);
        // Attach role to user context
        if (user) {
          user.role = res.data.data.role;
        }
      }).catch(() => {});
    }
  }, [orgId, user]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar orgName={orgName} orgId={orgId || ''} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-8">
          <Routes>
            <Route index element={<UsageOverview orgId={orgId || ''} />} />
            <Route path="team" element={<TeamManagement orgId={orgId || ''} />} />
            <Route path="activity" element={<ActivityLog orgId={orgId || ''} />} />
            <Route path="api-key" element={<ApiKeyManager orgId={orgId || ''} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
