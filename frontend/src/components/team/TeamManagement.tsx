import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, Trash2, Shield, User, Mail, X, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface Member {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
}

interface Invite {
  id: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  status: string;
  created_at: string;
}

export default function TeamManagement({ orgId }: { orgId: string }) {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '' });

  const isAdmin = user?.role === 'ADMIN';

  const fetchData = async () => {
    try {
      const [mRes, iRes] = await Promise.all([
        api.get(`/orgs/${orgId}/members`),
        isAdmin ? api.get(`/orgs/${orgId}/invites`) : Promise.resolve({ data: { data: [] } }),
      ]);
      setMembers(mRes.data.data);
      setInvites(iRes.data.data.filter((i: Invite) => i.status === 'PENDING'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [orgId, isAdmin]);

  const changeRole = async (userId: string, role: string) => {
    try {
      await api.patch(`/orgs/${orgId}/members/${userId}/role`, { role });
      toast.success('Role updated');
      fetchData();
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const removeMember = async (userId: string, email: string) => {
    if (!confirm(`Remove ${email} from the organization?`)) return;
    try {
      await api.delete(`/orgs/${orgId}/members/${userId}`);
      toast.success('Member removed');
      fetchData();
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/orgs/${orgId}/invites`, inviteForm);
      toast.success(`Invite sent to ${inviteForm.email}`);
      setShowInvite(false);
      setInviteForm({ email: '' });
      fetchData();
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const cancelInvite = async (inviteId: string) => {
    try {
      await api.delete(`/orgs/${orgId}/invites/${inviteId}`);
      toast.success('Invite cancelled');
      fetchData();
    } catch (err) { toast.error('Failed'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Team</h2>
          <p className="text-gray-500 text-sm mt-1">{members.length} member{members.length !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <button onClick={() => setShowInvite(true)} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
            <UserPlus className="w-4 h-4" /> Invite Member
          </button>
        )}
      </div>

      {/* Members list */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="divide-y divide-gray-100">
          {members.map(member => (
            <div key={member.id} className="flex items-center gap-4 px-6 py-4">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-semibold text-sm flex-shrink-0">
                {member.first_name?.[0]}{member.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm">{member.first_name} {member.last_name}</p>
                <p className="text-gray-400 text-xs truncate">{member.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${member.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                  {member.role}
                </span>
                {isAdmin && member.email !== user?.email && (
                  <button onClick={() => removeMember(member.id, member.email)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Invites */}
      {isAdmin && invites.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-gray-900 px-1">Pending Invites</h3>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-100">
              {invites.map(invite => (
                <div key={invite.id} className="flex items-center gap-4 px-6 py-4 bg-gray-50/50">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 flex-shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{invite.email}</p>
                    <p className="text-gray-400 text-xs flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Sent {format(new Date(invite.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-700">
                      {invite.role}
                    </span>
                    <button onClick={() => cancelInvite(invite.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Invite Team Member</h3>
              <button onClick={() => setShowInvite(false)} className="text-gray-400 hover:text-gray-600 p-2">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={sendInvite} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input
                  type="email" required
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  placeholder="name@company.com"
                />
              </div>

              <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 shadow-lg shadow-blue-200 transition mt-4">
                Send Invitation
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
