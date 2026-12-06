import React, { useState, useEffect } from 'react';
import { authAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Shield, 
  Crown, 
  Users, 
  Search, 
  Check, 
  AlertCircle, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  Lock,
  UserCheck
} from 'lucide-react';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await authAPI.getUsers();
      if (res.data.success) {
        setUsers(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load users in admin dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, targetRole) => {
    try {
      setUpdatingId(userId);
      const res = await authAPI.updateUserRole(userId, targetRole);
      if (res.data.success) {
        setActionMessage({
          type: 'success',
          text: res.data.message || `User successfully updated to ${targetRole.replace('_', ' ')}`
        });
        setTimeout(() => setActionMessage(null), 3500);
        await loadUsers();
      }
    } catch (err) {
      console.error('Failed to update role', err);
      setActionMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update user role'
      });
      setTimeout(() => setActionMessage(null), 3500);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase().trim();
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  const eventCreators = filteredUsers.filter((u) => u.role === 'EVENT_CREATOR');
  const availableWorkers = filteredUsers.filter((u) => u.role === 'WORKER');

  return (
    <div className="space-y-6 pb-20 text-left">
      
      {/* 1. Master Admin Header Banner - Solid Obsidian (No Gradient) */}
      <div className="bg-[#101010] text-[#FDFCF8] rounded-3xl p-6 sm:p-8 shadow-xl shadow-black/10 border border-[#101010] relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-[#FDFCF8] text-[#101010] px-3 py-1 rounded-full text-xs font-mono font-black tracking-wider uppercase shadow-xs flex items-center gap-1.5">
                <Crown size={14} /> Master Admin Authority
              </span>
              <span className="bg-[#FDFCF8]/10 text-[#FDFCF8] px-3 py-1 rounded-full text-xs font-mono border border-[#FDFCF8]/15">
                {user?.email}
              </span>
            </div>

            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#FDFCF8] tracking-tight">
              Event Creator Authorization Hub
            </h1>

            <p className="text-xs sm:text-sm text-[#FDFCF8]/80 max-w-2xl leading-relaxed">
              You are the designated master administrator. You have exclusive authority to appoint and authorize Event Creators.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FDFCF8]/10 border border-[#FDFCF8]/15 text-xs text-[#FDFCF8] space-y-1 max-w-xs shrink-0">
            <div className="font-bold flex items-center gap-1.5 text-[#FDFCF8]">
              <Lock size={14} /> Privacy Enforced
            </div>
            <p className="text-[11px] text-[#FDFCF8]/70 leading-tight">
              Department workers and team leaders operating under an Event Creator are private and hidden from this console.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Notification / Alert Message */}
      {actionMessage && (
        <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 shadow-sm ${
          actionMessage.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {actionMessage.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* 3. Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E6E1D8] rounded-[20px] p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#5E5A52]">Authorized Event Creators</span>
            <div className="text-3xl font-black font-display text-[#141414] mt-1">
              {users.filter(u => u.role === 'EVENT_CREATOR').length}
            </div>
            <p className="text-[11px] text-[#948F84] mt-0.5">Empowered to create and manage events</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#FBF0DA] text-[#8A5A00] border border-[#F5A524]/30 flex items-center justify-center">
            <Crown size={24} />
          </div>
        </div>

        <div className="bg-white border border-[#E6E1D8] rounded-[20px] p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#5E5A52]">Available Users for Promotion</span>
            <div className="text-3xl font-black font-display text-[#141414] mt-1">
              {users.filter(u => u.role === 'WORKER').length}
            </div>
            <p className="text-[11px] text-[#948F84] mt-0.5">Independent users not assigned under any event</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#F1EEE8] text-[#141414] border border-[#E6E1D8] flex items-center justify-center">
            <Users size={24} />
          </div>
        </div>
      </div>

      {/* 4. User Search & Management Stage */}
      <div className="bg-white border border-[#E6E1D8] rounded-[20px] p-5 sm:p-6 space-y-4">
        
        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-[#141414]">
              Users & Event Creator Roles
            </h3>
            <p className="text-xs text-[#5E5A52]">
              Click Promote to grant Event Creator authority to any registered user
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#948F84]" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input input-sm w-full pl-9 bg-[#F1EEE8] focus:bg-white rounded-xl border-[#E6E1D8] focus:border-[#141414] focus:outline-none text-xs text-[#141414] placeholder:text-[#948F84]"
            />
          </div>
        </div>

        {/* User List */}
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="loading loading-spinner text-[#141414] loading-md"></span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-16 text-xs text-[#948F84] space-y-2">
            <Users size={32} className="mx-auto text-[#E6E1D8]" />
            <p>No eligible users found.</p>
            <p className="text-[11px] text-[#948F84]">
              (Note: Users currently operating inside an event's departments are protected and hidden from this view.)
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredUsers.map((u) => {
              const isCreator = u.role === 'EVENT_CREATOR';
              const isUpdating = updatingId === u.id;

              return (
                <div
                  key={u.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isCreator
                      ? 'bg-[#FBF0DA]/50 border-[#F5A524]/40'
                      : 'bg-[#F1EEE8] border-[#E6E1D8]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.name}`}
                      alt={u.name}
                      className="w-11 h-11 rounded-2xl bg-white border border-[#E6E1D8] object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#141414] truncate">{u.name}</span>
                        {isCreator ? (
                          <span className="badge badge-xs bg-[#F5A524] text-[#1a1200] border-none font-bold tracking-wide">
                            👑 EVENT CREATOR
                          </span>
                        ) : (
                          <span className="badge badge-xs bg-[#E6E1D8] text-[#141414] border-none font-bold">
                            WORKER
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5E5A52] truncate mt-0.5">{u.email}</div>
                      <div className="text-[11px] text-[#948F84] font-mono mt-0.5">
                        {u.phone || 'No phone registered'}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isCreator ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleRoleChange(u.id, 'WORKER')}
                        className="btn btn-xs bg-[#E6E1D8] hover:bg-[#8F2D20] text-[#141414] hover:text-white border-none rounded-full px-3 font-bold gap-1"
                        title="Revoke Event Creator authority"
                      >
                        <ArrowDownRight size={13} />
                        {isUpdating ? 'Revoking...' : 'Revoke Creator'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleRoleChange(u.id, 'EVENT_CREATOR')}
                        className="btn btn-xs bg-[#141414] hover:bg-[#26241f] text-[#F7F5F1] border-none rounded-full px-3.5 font-semibold gap-1.5 touch-active"
                        title="Promote this user to Event Creator"
                      >
                        <Crown size={13} />
                        {isUpdating ? 'Promoting...' : 'Promote to Event Creator'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

    </div>
  );
};

export default AdminDashboard;
