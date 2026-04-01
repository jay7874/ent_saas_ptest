import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, Users, Activity, Key, LogOut, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface SidebarProps {
  orgName: string;
  orgId: string;
}

export default function Sidebar({ orgName, orgId }: SidebarProps) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    toast.success('Logged out');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-4 px-6 py-4 rounded-2xl text-sm transition-all duration-300 ${
      isActive 
        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 scale-[1.02]' 
        : 'text-gray-500 hover:bg-gray-50 hover:text-blue-600'
    }`;

  const base = `/dashboard/${orgId}`;

  return (
    <aside className="w-72 bg-white border-r border-gray-100 flex flex-col h-screen sticky top-0 shadow-sm">
      <div className="p-8">
        <div className="flex items-center gap-4 group cursor-pointer">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-3 shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-black text-gray-900 text-lg tracking-tight truncate">{orgName}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{user?.role}</p>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        <div className="px-4 mb-4">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Main Menu</p>
        </div>
        <NavLink to={base} end className={navClass}>
          <LayoutDashboard className="w-5 h-5" /> 
          <span className="font-bold tracking-tight text-base">Dashboard</span>
        </NavLink>
        <NavLink to={`${base}/team`} className={navClass}>
          <Users className="w-5 h-5" />
          <span className="font-bold tracking-tight text-base">Members</span>
        </NavLink>
        <NavLink to={`${base}/activity`} className={navClass}>
          <Activity className="w-5 h-5" />
          <span className="font-bold tracking-tight text-base">Activity</span>
        </NavLink>
        <NavLink to={`${base}/api-key`} className={navClass}>
          <Key className="w-5 h-5" />
          <span className="font-bold tracking-tight text-base">API Settings</span>
        </NavLink>
      </nav>

      <div className="p-6 bg-gray-50/50 m-4 rounded-3xl border border-gray-100">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center text-blue-600 font-black text-lg border border-gray-100">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-[11px] font-medium text-gray-400 truncate tracking-tight">{user?.email}</p>
          </div>
        </div>
        <button 
          onClick={handleLogout} 
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold text-red-600 bg-red-50/50 hover:bg-red-50 hover:scale-[1.02] transition-all active:scale-95 border border-red-100/50"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </aside>
  );
}
