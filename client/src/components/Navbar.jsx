import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useEvent } from '../context/EventContext';
import { useSocket } from '../context/SocketContext';
import { notificationAPI } from '../services/api';
import HealthBadge from './HealthBadge';
import UserRoleManagementModal from './UserRoleManagementModal';
import {
  Calendar,
  Bell,
  ChevronDown,
  LogOut,
  ShieldCheck
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout, isCreator } = useAuth();
  const { events, selectedEventId, currentEventData, switchEvent } = useEvent();
  const { isConnected, openIssueChat } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  // Fetch notifications for the current user and active event
  const fetchNotifications = async () => {
    try {
      const res = await notificationAPI.getAll({ eventId: selectedEventId });
      if (res.data.success) {
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unreadCount || 0);
      }
    } catch (e) {
      console.error('Failed to load notifications', e);
    }
  };

  useEffect(() => {
    if (user && selectedEventId) {
      fetchNotifications();
    }
  }, [user, selectedEventId]);

  const handleNotificationClick = async (notif) => {
    try {
      await notificationAPI.markRead(notif.id);
      fetchNotifications();
      if (notif.issueId) {
        openIssueChat(notif.issueId);
      }
      setIsNotifOpen(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead({ eventId: selectedEventId });
      fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const currentEvent = events.find(e => e.id === selectedEventId);

  return (
    <header className="sticky top-0 z-30 bg-[#FDFCF8]/95 backdrop-blur-xl border-b border-[#E3DBCC] px-3 sm:px-6 py-2.5 shadow-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">

        {/* Left: Brand & Event Selector */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#101010] flex items-center justify-center text-[#FDFCF8] font-black text-base sm:text-lg shadow-md shadow-black/10">
              ⚡
            </div>
            <div className="hidden sm:block">
              <h1 className="font-display font-black text-base sm:text-lg tracking-tight leading-none text-[#101010]">
                EventOps
              </h1>
              <span className="text-[9px] text-[#5C574E] uppercase tracking-wider font-bold">
                Mobile Command
              </span>
            </div>
          </div>

          {/* Event Selector Dropdown */}
          <div className="dropdown">
            <label tabIndex={0} className="btn btn-sm border border-[#E3DBCC] hover:border-[#101010] bg-[#FDFCF8] hover:bg-[#F3F0E9] text-[#101010] hover:text-[#101010] flex items-center gap-1.5 max-w-[160px] sm:max-w-xs truncate normal-case rounded-xl shadow-xs">
              <Calendar size={14} className="text-[#101010] shrink-0" />
              <span className="truncate font-semibold text-xs sm:text-sm">
                {events.length === 0 ? 'No Assigned Events' : (currentEvent ? currentEvent.name : 'Select Event')}
              </span>
              <ChevronDown size={13} className="text-[#5C574E] shrink-0" />
            </label>
            <ul tabIndex={0} className="dropdown-content z-50 flex flex-col gap-1 p-2 shadow-modal bg-[#FDFCF8] border border-[#E3DBCC] rounded-2xl w-72 sm:w-80 mt-2">
              <li className="text-[11px] font-bold uppercase tracking-wider text-[#5C574E] px-3 py-1">
                Active Events ({events.length})
              </li>
              {events.length === 0 ? (
                <li className="p-3 text-center text-xs text-[#5C574E] italic">
                  No assigned events for your account
                </li>
              ) : (
                events.map((evt) => {
                  const isSelected = selectedEventId === evt.id;
                  return (
                    <li key={evt.id}>
                      <button
                        onClick={() => switchEvent(evt.id)}
                        className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl transition-all ${
                          isSelected
                            ? 'bg-[#101010] hover:bg-[#1E1E1E] text-[#FDFCF8] font-bold'
                            : 'bg-transparent hover:bg-[#F3F0E9] text-[#101010]'
                        }`}
                      >
                        <div className="flex flex-col text-left min-w-0">
                          <span className={`text-xs sm:text-sm font-semibold truncate ${isSelected ? 'text-[#FDFCF8]' : 'text-[#101010]'}`}>
                            {evt.name}
                          </span>
                          <span className={`text-[11px] truncate ${isSelected ? 'text-[#E3DBCC]' : 'text-[#5C574E]'}`}>
                            {evt.location}
                          </span>
                        </div>
                        <div className="shrink-0">
                          <HealthBadge status={evt.healthStatus} label={evt.healthStatus === 'CRITICAL' ? '🔴' : evt.healthStatus === 'ATTENTION_NEEDED' ? '🟡' : '🟢'} size="sm" />
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>

        {/* Right: Health Status, Live Socket, Notifications, User Menu */}
        <div className="flex items-center gap-2.5 sm:gap-4">

          {/* Active Event Health Indicator (Desktop) */}
          {events.length > 0 && currentEventData?.health && (
            <div className="hidden lg:flex items-center gap-2 bg-[#FDFCF8] border border-[#E3DBCC] px-3.5 py-1.5 rounded-2xl shadow-xs">
              <span className="text-xs font-semibold text-[#5C574E]">Health:</span>
              <HealthBadge
                status={currentEventData.health.healthStatus}
                label={currentEventData.health.healthLabel}
                size="sm"
              />
            </div>
          )}

          {/* WebSockets Real-time status */}
          <div className="tooltip tooltip-bottom" data-tip={isConnected ? 'Live Real-time WebSockets Connected' : 'Connecting to live updates...'}>
            <div className={`px-2.5 py-1.5 rounded-2xl flex items-center gap-2 text-xs font-mono border shadow-xs transition-colors ${isConnected
              ? 'text-[#101010] bg-[#FDFCF8] border-[#E3DBCC]'
              : 'text-[#5C574E] bg-[#FDFCF8] border-[#E3DBCC]/60'
              }`}>
              <span className={`w-2 h-2 rounded-full bg-[#101010] ${isConnected ? 'animate-pulse' : 'opacity-40'}`}></span>
              <span className="hidden sm:inline text-[10px] uppercase font-black tracking-wide">{isConnected ? 'LIVE' : 'SYNCING'}</span>
            </div>
          </div>

          {/* Notifications Dropdown */}
          <div className="dropdown dropdown-end">
            <label
              tabIndex={0}
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="btn btn-ghost btn-circle btn-sm w-9 h-9 relative text-[#101010] hover:bg-[#F3F0E9] rounded-xl"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="badge badge-xs min-h-0 h-4 bg-[#8F2D20] text-[#FDFCF8] absolute -top-0.5 -right-0.5 text-[10px] font-bold px-1.5 py-0.5 shadow-sm">
                  {unreadCount}
                </span>
              )}
            </label>
            <div tabIndex={0} className="dropdown-content z-50 card card-compact w-80 sm:w-96 p-0 shadow-modal bg-[#FDFCF8] border border-[#E3DBCC] rounded-2xl mt-2">
              <div className="card-body p-3.5">
                <div className="flex items-center justify-between border-b border-[#E3DBCC] pb-2.5">
                  <h3 className="font-display font-bold text-sm text-[#101010] flex items-center gap-1.5">
                    <Bell size={14} className="text-[#101010]" />
                    Event Notifications
                  </h3>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-[11px] font-bold text-[#101010] hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 py-1">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#5C574E]">
                      No notifications for this event yet.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`p-2.5 rounded-xl cursor-pointer text-left transition-all border ${notif.read ? 'bg-[#FDFCF8] border-[#E3DBCC] opacity-75' : 'bg-[#F3F0E9] border-[#E3DBCC] shadow-xs'
                          } hover:bg-[#E3DBCC]/30`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className={notif.type?.includes('CRITICAL') ? 'text-[#8F2D20] font-bold flex items-center gap-1' : 'text-[#101010] font-bold'}>
                            {notif.title}
                          </span>
                          <span className="text-[10px] text-[#5C574E] font-mono">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-[#5C574E] mt-1 line-clamp-2">
                          {notif.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* User Account & Role Menu Dropdown */}
          <div className="dropdown dropdown-end">
            <label tabIndex={0} className="btn btn-ghost h-auto min-h-0 py-1.5 px-2.5 sm:px-3 gap-2 sm:gap-2.5 rounded-2xl border border-[#E3DBCC] bg-[#FDFCF8] hover:bg-[#F3F0E9] shadow-xs flex items-center transition-all cursor-pointer">
              <div className="avatar">
                <div className="w-8 h-8 rounded-full ring-2 ring-[#101010]/20 ring-offset-1">
                  <img src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name}`} alt={user?.name} />
                </div>
              </div>
              <div className="hidden sm:flex flex-col text-left pr-1 leading-tight">
                <span className="text-xs font-bold text-[#101010] truncate max-w-[120px]">{user?.name}</span>
                <span className="text-[10px] font-mono font-extrabold text-[#101010] uppercase tracking-wide mt-0.5">
                  {user?.role === 'MASTER_ADMIN' ? '🛡️ MASTER ADMIN' : user?.role === 'EVENT_CREATOR' ? '👑 CREATOR' : user?.role === 'TEAM_LEADER' ? '👔 LEADER' : '👷 WORKER'}
                </span>
              </div>
              <ChevronDown size={14} className="text-[#5C574E] shrink-0 ml-0.5" />
            </label>
            <ul tabIndex={0} className="dropdown-content z-50 flex flex-col p-2 shadow-modal bg-[#FDFCF8] border border-[#E3DBCC] rounded-2xl w-64 mt-2 space-y-1">
              <div className="px-3 py-2.5 border-b border-[#E3DBCC]">
                <div className="font-bold text-[#101010] text-sm">{user?.name}</div>
                <div className="text-[11px] text-[#5C574E] truncate mt-0.5">{user?.email}</div>
                <div className="mt-2">
                  <span className="badge bg-[#101010] text-[#FDFCF8] badge-sm font-bold text-[10px] tracking-wide shadow-xs">
                    {user?.role?.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {isCreator && (
                <li>
                  <button
                    onClick={() => setIsRoleModalOpen(true)}
                    className="w-full text-xs font-bold text-[#101010] flex items-center gap-2 px-3 py-2 hover:bg-[#F3F0E9] rounded-xl transition-colors"
                  >
                    <ShieldCheck size={15} /> Manage Roles & Teams
                  </button>
                </li>
              )}

              <li>
                <button
                  onClick={logout}
                  className="w-full text-xs font-bold text-[#8F2D20] flex items-center gap-2 px-3 py-2 hover:bg-[#8F2D20]/10 rounded-xl transition-colors"
                >
                  <LogOut size={15} /> Log Out
                </button>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* Role Management Modal (Creator Only) */}
      <UserRoleManagementModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </header>
  );
};

export default Navbar;
