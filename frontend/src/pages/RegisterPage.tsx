import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Building2 } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('token');
  const initialEmail = searchParams.get('email') || '';

  const [form, setForm] = useState({ 
    email: initialEmail, 
    password: '', 
    firstName: '', 
    lastName: '', 
    orgName: '' 
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setForm(prev => ({ ...prev, email: initialEmail }));
    }
  }, [initialEmail]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      const data = { ...form, inviteToken };
      const org = await register(data);
      if (inviteToken) {
        toast.success('Joined organization successfully!');
      } else {
        toast.success(`Organization "${org.name}" created!`);
      }
      navigate(`/dashboard/${org.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 rounded-xl p-3 mb-4">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {inviteToken ? 'Join Organization' : 'Create your account'}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {inviteToken ? 'Create an account to accept your invitation' : 'Set up your organization in seconds'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.firstName} onChange={set('firstName')} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.lastName} onChange={set('lastName')} />
            </div>
          </div>
          
          {!inviteToken && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
              <input required className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.orgName} onChange={set('orgName')} placeholder="Acme Inc." />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input 
              type="email" required 
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50" 
              value={form.email} 
              onChange={set('email')} 
              placeholder="you@company.com"
              disabled={!!inviteToken && !!initialEmail}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" required minLength={8} className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.password} onChange={set('password')} placeholder="Min. 8 characters" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-60">
            {loading ? 'Processing...' : (inviteToken ? 'Join Organization' : 'Create account')}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{' '}
          <Link 
            to={`/login${inviteToken ? `?redirect=${encodeURIComponent(`/accept-invite?token=${inviteToken}${initialEmail ? `&email=${encodeURIComponent(initialEmail)}` : ''}`)}` : ''}`} 
            className="text-blue-600 hover:underline font-medium"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

