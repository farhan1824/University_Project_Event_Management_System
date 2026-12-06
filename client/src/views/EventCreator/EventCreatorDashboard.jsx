import React, { useState, useEffect } from 'react';
import { useEvent } from '../../context/EventContext';
import { useSocket } from '../../context/SocketContext';
import { activityAPI, eventAPI } from '../../services/api';
import HealthBadge from '../../components/HealthBadge';
import CreateEventModal from '../../components/CreateEventModal';
import AddDepartmentModal from '../../components/AddDepartmentModal';
import CreateTaskModal from '../../components/CreateTaskModal';
import UserRoleManagementModal from '../../components/UserRoleManagementModal';
import CollaborationManagerModal from '../../components/CollaborationManagerModal';
import {
  CheckCircle,
  CheckCircle2,
  Clock,
  AlertOctagon,
  AlertTriangle,
  TrendingUp,
  Plus,
  ShieldAlert,
  Layers,
  Users,
  MessageSquare,
  Calendar,
  Activity,
  Sparkles,
  ShieldCheck,
  CalendarPlus
} from 'lucide-react';

export const EventCreatorDashboard = () => {
  const { events, currentEventData, selectedEventId, refreshEventData } = useEvent();
  const { openIssueChat } = useSocket();

  const [activities, setActivities] = useState([]);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isCollabModalOpen, setIsCollabModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [completingEvent, setCompletingEvent] = useState(false);

  // Fetch activity log
  useEffect(() => {
    if (selectedEventId) {
      loadActivities();
    } else {
      setActivities([]);
    }
  }, [selectedEventId]);

  const loadActivities = async () => {
    try {
      const res = await activityAPI.getAll({ eventId: selectedEventId, limit: 8 });
      if (res.data.success) {
        setActivities(res.data.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Mark event as completed & schedule 3-month auto-deletion
  const handleCompleteEvent = async () => {
    if (!selectedEventId) return;
    try {
      setCompletingEvent(true);
      const res = await eventAPI.complete(selectedEventId);
      if (res.data.success) {
        if (refreshEventData) refreshEventData();
        setIsCompleteModalOpen(false);
      }
    } catch (err) {
      console.error('Failed to complete event:', err);
      alert(err.response?.data?.message || 'Failed to complete event');
    } finally {
      setCompletingEvent(false);
    }
  };

  // If no events exist in the system yet, show onboarding screen
  if (!events || events.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-[#101010] text-[#FDFCF8] mx-auto flex items-center justify-center text-4xl shadow-xl shadow-black/10 animate-pulse-subtle">
          🎪
        </div>

        <div className="space-y-2">
          <span className="bg-[#101010]/10 text-[#101010] px-3 py-1 rounded-full text-xs font-mono uppercase font-bold tracking-wider border border-[#101010]/15">
            👑 Event Creator Command Center
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#101010] tracking-tight">
            Welcome to EventOps!
          </h1>
          <p className="text-sm text-[#5C574E] max-w-md mx-auto">
            You are the primary organizer. Start by creating your first event, then configure departments and assign team leaders.
          </p>
        </div>

        <div className="card-premium p-6 sm:p-8 space-y-5 text-left bg-[#FDFCF8] border border-[#E3DBCC] rounded-3xl shadow-sm">
          <h3 className="font-display font-bold text-base text-[#101010] flex items-center gap-2">
            <Sparkles size={18} className="text-[#101010]" /> Setup Workflow:
          </h3>
          <ol className="steps steps-vertical sm:steps-horizontal w-full text-xs font-semibold text-[#5C574E]">
            <li className="step step-neutral">Create Event</li>
            <li className="step">Add Departments</li>
            <li className="step">Assign Leaders</li>
            <li className="step">Create Tasks</li>
          </ol>

          <div className="pt-3 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => setIsEventModalOpen(true)}
              className="btn bg-[#101010] hover:bg-[#101010]/90 text-[#FDFCF8] flex-1 rounded-2xl font-bold shadow-md gap-2 border-none touch-active"
            >
              <CalendarPlus size={18} /> Create Your First Event
            </button>
            <button
              onClick={() => setIsRoleModalOpen(true)}
              className="btn btn-outline border-[#E3DBCC] hover:bg-[#F3F0E9] text-[#101010] rounded-2xl font-semibold gap-2 touch-active"
            >
              <ShieldCheck size={18} /> View Registered Users
            </button>
          </div>
        </div>

        {/* Modals */}
        <CreateEventModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} />
        <UserRoleManagementModal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} />
      </div>
    );
  }

  // If loading event details
  if (!currentEventData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <span className="loading loading-spinner loading-lg text-[#101010]"></span>
        <p className="mt-3 text-sm text-[#5C574E]">Loading operational command center...</p>
      </div>
    );
  }

  const { event, health } = currentEventData;
  const stats = health?.stats || {};
  const departmentStats = health?.departmentStats || [];
  const criticalIssues = health?.criticalIssues || [];
  const upcomingDeadlines = health?.upcomingDeadlines || [];

  return (
    <div className="space-y-6 pb-24 text-left">

      {/* 1. Header Banner & Action Bar - Solid Obsidian (No Gradient) */}
      <div className="bg-[#101010] text-[#FDFCF8] rounded-3xl p-5 sm:p-7 shadow-xl shadow-black/10 border border-[#101010] relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-[#FDFCF8]/10 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase text-[#FDFCF8]/90">
                👑 Organizer Command
              </span>
              <HealthBadge status={health.healthStatus} label={health.healthLabel} size="md" />
            </div>

            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#FDFCF8] tracking-tight">
              {event.name}
            </h1>

            <p className="text-xs sm:text-sm text-[#FDFCF8]/80 max-w-2xl leading-relaxed">
              {event.description || 'Centralized operational visibility, department health, and critical issue escalation.'}
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0">
            {event.status === 'COMPLETED' ? (
              <span className="badge badge-sm bg-[#FDFCF8]/10 text-[#FDFCF8] border border-[#FDFCF8]/30 text-[11px] font-bold gap-1 py-2 px-2.5">
                <CheckCircle2 size={13} className="text-[#FDFCF8]" /> Event Completed
              </span>
            ) : (
              <button
                onClick={() => setIsCompleteModalOpen(true)}
                className="btn btn-sm bg-[#101010] hover:bg-[#101010]/80 text-[#FDFCF8] border border-[#FDFCF8]/40 rounded-xl font-bold gap-1.5 touch-active"
                title="Mark Event as Completed & schedule 3-month auto-deletion"
              >
                <CheckCircle2 size={15} /> Complete Event
              </button>
            )}
            <button
              onClick={() => setIsCollabModalOpen(true)}
              className="btn btn-sm bg-[#FDFCF8] text-[#101010] hover:bg-[#FDFCF8]/90 rounded-xl font-bold shadow-md border border-[#FDFCF8] gap-1.5 touch-active"
              title="Invite another Event Creator to share volunteers and co-manage this event"
            >
              <Users size={15} /> Volunteer Sharing & Collab
            </button>
            <button
              onClick={() => setIsRoleModalOpen(true)}
              className="btn btn-sm bg-[#FDFCF8] text-[#101010] hover:bg-[#FDFCF8]/90 rounded-xl font-bold shadow-md border border-[#FDFCF8] gap-1.5 touch-active"
            >
              <ShieldCheck size={15} /> Team & Roles
            </button>
            <button
              onClick={() => setIsTaskModalOpen(true)}
              className="btn btn-sm bg-[#E3DBCC] hover:bg-[#E3DBCC]/90 text-[#101010] rounded-xl font-bold gap-1.5 touch-active"
            >
              <Plus size={15} /> Add Task
            </button>
            <button
              onClick={() => setIsDeptModalOpen(true)}
              className="btn btn-sm bg-[#FDFCF8]/20 hover:bg-[#FDFCF8]/30 text-[#FDFCF8] border border-[#FDFCF8]/20 rounded-xl font-medium gap-1.5 touch-active"
            >
              <Layers size={15} /> Add Dept
            </button>
            <button
              onClick={() => setIsEventModalOpen(true)}
              className="btn btn-sm btn-ghost text-[#FDFCF8]/80 hover:bg-[#FDFCF8]/10 rounded-xl font-medium gap-1.5 touch-active"
            >
              <Calendar size={15} /> New Event
            </button>
          </div>
        </div>

        {/* 3-Month Data Retention Banner (Only shown when marked COMPLETED) */}
        {event.status === 'COMPLETED' && (
          <div className="mt-4 p-3.5 rounded-2xl bg-[#6E4A0C]/20 border border-[#6E4A0C]/40 text-[#FDFCF8] flex items-start gap-3 relative z-10 shadow-lg">
            <AlertTriangle size={18} className="text-[#E3DBCC] shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-sm text-[#FDFCF8] flex items-center gap-2">
                <span>Event Finalized & Completed</span>
                <span className="badge badge-xs bg-[#E3DBCC] text-[#101010] font-bold">3-Month Retention</span>
              </p>
              <p className="text-[#FDFCF8]/90 leading-relaxed">
                This event has been marked as Completed. In accordance with data retention policies, all event tasks, proofs, chats, and records are scheduled for automatic permanent deletion on{' '}
                <strong className="text-[#FDFCF8] underline">
                  {event.scheduledDeletionAt
                    ? new Date(event.scheduledDeletionAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                    : 'in 3 months'}
                </strong>.
              </p>
            </div>
          </div>
        )}

        {/* Health Advisory Banner */}
        <div className={`mt-5 p-3 rounded-2xl border text-xs flex items-center gap-2.5 relative z-10 ${health.healthStatus === 'CRITICAL'
          ? 'bg-[#8F2D20]/20 border-[#8F2D20]/40 text-[#F2A99B] font-semibold'
          : health.healthStatus === 'ATTENTION_NEEDED'
            ? 'bg-[#6E4A0C]/20 border-[#6E4A0C]/40 text-[#E3DBCC] font-medium'
            : 'bg-[#16a34a]/20 border-[#16a34a]/40 text-[#FDFCF8] font-medium'
          }`}>
          {health.healthStatus === 'CRITICAL' ? <AlertOctagon size={18} className="shrink-0 animate-bounce" /> : <Sparkles size={18} className="shrink-0" />}
          <span>{health.healthMessage}</span>
        </div>
      </div>

      {/* 2. Key Metrics Stats Cards (Clean flat off-white cards with nude borders) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">

        {/* Overall Progress */}
        <div className="card-premium p-4 flex flex-col justify-between bg-[#FDFCF8] border border-[#E3DBCC] rounded-2xl">
          <span className="text-[11px] font-bold text-[#5C574E] uppercase tracking-wider">Overall Progress</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-display text-[#101010]">{health.overallProgress}%</span>
            <TrendingUp size={20} className="text-[#5C574E]" />
          </div>
          <progress className="progress progress-neutral w-full h-1.5 mt-2 bg-[#E3DBCC]/40" value={health.overallProgress} max="100"></progress>
        </div>

        {/* Completed */}
        <div className="card-premium p-4 flex flex-col justify-between bg-[#FDFCF8] border border-[#E3DBCC] rounded-2xl">
          <span className="text-[11px] font-bold text-[#16a34a] uppercase tracking-wider">Completed</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-display text-[#16a34a]">{stats.completed || 0}</span>
            <CheckCircle size={20} className="text-[#16a34a]" />
          </div>
          <span className="text-[10px] text-[#5C574E]">of {stats.total || 0} total tasks</span>
        </div>

        {/* In Progress */}
        <div className="card-premium p-4 flex flex-col justify-between bg-[#FDFCF8] border border-[#E3DBCC] rounded-2xl">
          <span className="text-[11px] font-bold text-[#101010] uppercase tracking-wider">In Progress</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-display text-[#101010]">{stats.inProgress || 0}</span>
            <Clock size={20} className="text-[#5C574E]" />
          </div>
          <span className="text-[10px] text-[#5C574E]">actively working</span>
        </div>

        {/* Overdue */}
        <div className={`card-premium p-4 flex flex-col justify-between bg-[#FDFCF8] rounded-2xl border ${(stats.overdue || 0) > 0 ? 'border-[#6E4A0C] bg-[#F3F0E9]' : 'border-[#E3DBCC]'
          }`}>
          <span className="text-[11px] font-bold text-[#6E4A0C] uppercase tracking-wider">Overdue</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-display text-[#6E4A0C]">{stats.overdue || 0}</span>
            <AlertTriangle size={20} className="text-[#6E4A0C]" />
          </div>
          <span className="text-[10px] text-[#5C574E]">past target deadline</span>
        </div>

        {/* Blocked */}
        <div className={`card-premium p-4 flex flex-col justify-between bg-[#FDFCF8] rounded-2xl border ${(stats.blocked || 0) > 0 ? 'border-[#8F2D20] bg-[#F3F0E9]' : 'border-[#E3DBCC]'
          }`}>
          <span className="text-[11px] font-bold text-[#8F2D20] uppercase tracking-wider">Blocked</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-display text-[#8F2D20]">{stats.blocked || 0}</span>
            <AlertOctagon size={20} className="text-[#8F2D20]" />
          </div>
          <span className="text-[10px] text-[#5C574E]">stopped by problems</span>
        </div>

        {/* Escalated Issues */}
        <div className={`card-premium p-4 flex flex-col justify-between bg-[#FDFCF8] rounded-2xl border ${criticalIssues.length > 0 ? 'border-[#8F2D20] bg-[#F3F0E9]' : 'border-[#E3DBCC]'
          }`}>
          <span className="text-[11px] font-bold text-[#8F2D20] uppercase tracking-wider">Escalated</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl sm:text-3xl font-black font-display text-[#8F2D20]">{criticalIssues.length}</span>
            <ShieldAlert size={20} className="text-[#8F2D20]" />
          </div>
          <span className="text-[10px] text-[#5C574E]">requires creator sign-off</span>
        </div>

      </div>

      {/* 3. Main Dashboard Grid: Critical Issues + Department Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left 2 Cols: Department Progress Matrix & Critical Escalations */}
        <div className="lg:col-span-2 space-y-6">

          {/* Critical Escalated Issues Hub */}
          <div className="card-premium p-5 sm:p-6 space-y-4 bg-[#FDFCF8] border border-[#E3DBCC] rounded-3xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E3DBCC]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-[#8F2D20]/10 text-[#8F2D20] border border-[#8F2D20]/20">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#101010]">
                    Critical Issues & Escalation Hub
                  </h2>
                  <p className="text-xs text-[#5C574E]">
                    Unresolved problems escalated from Team Leaders requiring organizer guidance
                  </p>
                </div>
              </div>
              <span className={`badge ${criticalIssues.length > 0 ? 'bg-[#8F2D20] text-[#FDFCF8] font-bold' : 'badge-ghost text-xs text-[#5C574E]'}`}>
                {criticalIssues.length} Active
              </span>
            </div>

            <div className="space-y-3">
              {criticalIssues.length === 0 ? (
                <div className="text-center py-8 bg-[#F3F0E9] rounded-2xl border border-dashed border-[#E3DBCC]">
                  <CheckCircle size={32} className="mx-auto text-[#16a34a] mb-2" />
                  <p className="text-sm font-bold text-[#101010]">No Unresolved Critical Issues</p>
                  <p className="text-xs text-[#5C574E] mt-0.5">All department tasks are progressing without escalations.</p>
                </div>
              ) : (
                criticalIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 rounded-2xl bg-[#F3F0E9] border border-[#E3DBCC] hover:border-[#101010]/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="badge badge-sm bg-[#8F2D20] text-[#FDFCF8] font-bold">🔴 ESCALATED</span>
                        <span className="badge badge-sm bg-[#FDFCF8] text-[#101010] border border-[#E3DBCC] font-semibold">{issue.category}</span>
                        <span className="text-xs text-[#5C574E]">
                          Dept: <strong className="text-[#101010]">{issue.departmentName || 'Department'}</strong>
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#101010] mt-1">{issue.title}</h3>
                      <p className="text-xs text-[#5C574E] line-clamp-1">{issue.description}</p>
                    </div>

                    <button
                      onClick={() => openIssueChat(issue.id)}
                      className="btn btn-sm bg-[#101010] hover:bg-[#101010]/80 text-[#FDFCF8] font-bold rounded-xl gap-1.5 shrink-0 border-none touch-active"
                    >
                      <MessageSquare size={15} />
                      Open Escalation Chat
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Department Progress Overview */}
          <div className="card-premium p-5 sm:p-6 space-y-4 bg-[#FDFCF8] border border-[#E3DBCC] rounded-3xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E3DBCC]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-[#101010]/5 text-[#101010] border border-[#101010]/10">
                  <Layers size={20} />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#101010]">
                    Department Progress & Operations
                  </h2>
                  <p className="text-xs text-[#5C574E]">
                    Live operational progress across all event departments
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsDeptModalOpen(true)}
                  className="btn btn-xs bg-[#FDFCF8] hover:bg-[#F3F0E9] text-[#101010] border border-[#E3DBCC] rounded-xl font-bold gap-1 shadow-xs"
                >
                  <Plus size={13} /> Add Dept
                </button>
                <span className="text-xs font-mono text-[#5C574E] font-bold">
                  {departmentStats.length} Depts
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {departmentStats.length === 0 ? (
                <div className="sm:col-span-2 text-center py-8 bg-[#F3F0E9] rounded-2xl border border-dashed border-[#E3DBCC] space-y-2 p-4">
                  <Layers size={32} className="mx-auto text-[#5C574E]/40" />
                  <p className="text-sm font-bold text-[#101010]">No Departments Configured</p>
                  <p className="text-xs text-[#5C574E]">Click "Add Department" to create your operational teams.</p>
                  <button
                    onClick={() => setIsDeptModalOpen(true)}
                    className="btn btn-xs bg-[#101010] hover:bg-[#101010]/90 text-[#FDFCF8] rounded-xl font-bold mt-1 border-none shadow-xs"
                  >
                    + Create Department
                  </button>
                </div>
              ) : (
                departmentStats.map((dept) => (
                  <div
                    key={dept.id}
                    className="p-4 rounded-2xl bg-[#F3F0E9] border border-[#E3DBCC] hover:border-[#101010]/20 transition-all space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: dept.colorCode || '#101010' }}></span>
                          <h3 className="font-bold text-sm text-[#101010]">{dept.name}</h3>
                        </div>
                        <span className="text-[11px] text-[#5C574E] block mt-0.5">
                          Leader: <strong className="text-[#101010] font-semibold">{dept.leader ? dept.leader.name : 'Unassigned'}</strong>
                        </span>
                      </div>
                      <span className="text-lg font-black font-display text-[#101010]">{dept.progress}%</span>
                    </div>

                    <progress
                      className="progress progress-neutral w-full h-2 bg-[#E3DBCC]"
                      value={dept.progress}
                      max="100"
                    ></progress>

                    <div className="flex items-center justify-between text-[11px] text-[#5C574E] pt-1 border-t border-[#E3DBCC]">
                      <span className="flex items-center gap-1 font-medium">
                        <CheckCircle size={12} className="text-[#16a34a]" />
                        {dept.completedTasks}/{dept.totalTasks} Tasks
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <Users size={12} />
                        {dept.membersCount} Workers
                      </span>
                      {dept.openIssuesCount > 0 && (
                        <span className="badge badge-xs bg-[#8F2D20] text-[#FDFCF8] font-bold">
                          {dept.openIssuesCount} Issues
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right 1 Col: Upcoming Deadlines & Real-time Activity Stream */}
        <div className="space-y-6">

          {/* Upcoming Deadlines */}
          <div className="card-premium p-5 space-y-4 bg-[#FDFCF8] border border-[#E3DBCC] rounded-3xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E3DBCC]">
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-[#6E4A0C]" />
                <h3 className="font-display font-bold text-base text-[#101010]">Upcoming Deadlines</h3>
              </div>
            </div>

            <div className="space-y-2.5">
              {upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-[#5C574E] py-6 text-center">No active upcoming deadlines.</p>
              ) : (
                upcomingDeadlines.map((item) => (
                  <div key={item.id} className="p-2.5 rounded-xl bg-[#F3F0E9] border border-[#E3DBCC] text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101010] truncate max-w-[160px]">{item.title}</span>
                      <span className={`badge badge-xs ${item.status === 'OVERDUE' ? 'bg-[#6E4A0C] text-[#FDFCF8] font-bold' : 'badge-ghost text-[#5C574E]'}`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#5C574E]">
                      <span>{item.departmentName}</span>
                      <span className="font-mono text-[#6E4A0C] font-bold">
                        {new Date(item.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Operational Activity Stream */}
          <div className="card-premium p-5 space-y-4 bg-[#FDFCF8] border border-[#E3DBCC] rounded-3xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E3DBCC]">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-[#101010]" />
                <h3 className="font-display font-bold text-base text-[#101010]">Live Activity Log</h3>
              </div>
            </div>

            <div className="space-y-3">
              {activities.length === 0 ? (
                <p className="text-xs text-[#5C574E] py-6 text-center">No activity recorded yet.</p>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 text-xs">
                    <div className="w-2 h-2 rounded-full bg-[#101010] mt-1.5 shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#101010] truncate">{act.userName}</span>
                        <span className="text-[10px] text-[#5C574E] font-mono">
                          {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[#5C574E] mt-0.5 leading-tight">{act.details}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Modals */}
      <CreateEventModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} />
      <AddDepartmentModal isOpen={isDeptModalOpen} onClose={() => setIsDeptModalOpen(false)} />
      <CreateTaskModal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} />
      <UserRoleManagementModal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} />
      <CollaborationManagerModal isOpen={isCollabModalOpen} onClose={() => setIsCollabModalOpen(false)} />

      {/* Complete Event Confirmation Modal */}
      {isCompleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#FDFCF8] border border-[#E3DBCC] rounded-3xl w-full max-w-md shadow-2xl p-6 text-left animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-[#8F2D20] mb-3">
              <div className="p-3 bg-[#8F2D20]/10 text-[#8F2D20] rounded-2xl border border-[#8F2D20]/20 shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-lg text-[#101010]">
                  Mark Event as Completed?
                </h3>
                <p className="text-xs text-[#5C574E]">Finalize operations & initiate retention schedule</p>
              </div>
            </div>

            <div className="p-4 bg-[#F3F0E9] rounded-2xl border border-[#E3DBCC] text-xs text-[#5C574E] space-y-2 mb-5">
              <p className="font-bold text-[#101010]">⚠️ Automated Data Deletion Policy:</p>
              <p>
                Marking this event as <strong>Completed</strong> finalizes all active operations and team tasks.
              </p>
              <p className="text-[#8F2D20] font-semibold leading-relaxed">
                In accordance with system policy, all associated records (tasks, photo proofs, issues, chat threads, departments, and logs) will be automatically and permanently deleted in 3 months (90 days).
              </p>
              <p className="text-[#5C574E] italic">
                No data is deleted and no countdown runs until you confirm this action.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={completingEvent}
                onClick={() => setIsCompleteModalOpen(false)}
                className="btn btn-sm btn-ghost rounded-xl text-[#5C574E]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={completingEvent}
                onClick={handleCompleteEvent}
                className="btn btn-sm bg-[#8F2D20] hover:bg-[#8F2D20]/90 text-[#FDFCF8] rounded-xl font-bold shadow-md gap-1.5 border-none"
              >
                {completingEvent ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : (
                  <>
                    <CheckCircle2 size={16} /> Confirm & Mark Completed
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default EventCreatorDashboard;
