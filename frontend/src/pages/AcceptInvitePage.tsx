import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CheckCircle, XCircle, Building2 } from 'lucide-react';

export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const email = params.get('email');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const accept = async () => {
    if (!user) {
      // Redirect to login, then come back
      const redirectUrl = `/accept-invite?token=${token}${email ? `&email=${encodeURIComponent(email)}` : ''}`;
      navigate(`/login?redirect=${encodeURIComponent(redirectUrl)}`);
      return;
    }
    setStatus('loading');
    try {
      const res = await api.post('/orgs/accept-invite', { token });
      const orgId = res.data.data.organizationId;
      setStatus('success');
      setTimeout(() => navigate(`/dashboard/${orgId}`), 2000);
    } catch (err: any) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Failed to accept invite');
    }
  };

  useEffect(() => {
    if (token && user) {
      accept();
    }
  }, [token, user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
        <div className="bg-blue-600 rounded-xl p-3 mb-6 w-fit mx-auto">
          <Building2 className="w-8 h-8 text-white" />
        </div>

        {!token && (
          <>
            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Invalid Invite Link</h1>
            <p className="text-gray-500 text-sm">This invite link is missing a token.</p>
          </>
        )}

        {token && status === 'idle' && !user && (
          <>
            <h1 className="text-xl font-bold text-gray-900 mb-2">You've been invited!</h1>
            <p className="text-gray-500 text-sm mb-6">Sign in or create an account to accept your invitation.</p>
            <div className="space-y-3">
              <Link 
                to={`/login?redirect=${encodeURIComponent(`/accept-invite?token=${token}${email ? `&email=${encodeURIComponent(email)}` : ''}`)}`} 
                className="block w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition"
              >
                Sign in
              </Link>
              <Link 
                to={`/register?token=${token}${email ? `&email=${encodeURIComponent(email)}` : ''}`} 
                className="block w-full border border-gray-300 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition"
              >
                Create account
              </Link>
            </div>
          </>
        )}

        {status === 'loading' && (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Accepting invite...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Welcome aboard!</h1>
            <p className="text-gray-500 text-sm">Redirecting to your dashboard...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900 mb-2">Invite Error</h1>
            <p className="text-gray-500 text-sm mb-4">{message}</p>
            <Link to="/login" className="text-blue-600 hover:underline text-sm">Go to login</Link>
          </>
        )}
      </div>
    </div>
  );
}
