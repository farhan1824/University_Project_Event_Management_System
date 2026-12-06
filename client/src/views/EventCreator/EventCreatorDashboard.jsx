import React, { useState, useEffect } from 'react';
import { useEvent } from '../../context/EventContext';
import { useSocket } from '../../context/SocketContext';
import { activityAPI, eventAPI } from '../../services/api';
import CreateEventModal from '../../components/CreateEventModal';
import AddDepartmentModal from '../../components/AddDepartmentModal';
import CreateTaskModal from '../../components/CreateTaskModal';
import UserRoleManagementModal from '../../components/UserRoleManagementModal';
import {
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Plus,
  Layers,
  MessageSquare,
  Calendar,
  Sparkles,
  ShieldCheck,
  CalendarPlus
} from 'lucide-react';

export const EventCreatorDashboard = () => {
  const { events, currentEventData, selectedEventId, loading: eventsLoading, detailsLoading, refreshEventData } = useEvent();
  const { openIssueChat } = useSocket();

  const [activities, setActivities] = useState([]);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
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

  // Avoid flashing the zero-events onboarding screen while events are still loading
  if (eventsLoading && (!events || events.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <span className="loading loading-spinner loading-lg text-[#141414]"></span>
        <p className="mt-3 text-sm text-[#5E5A52]">Loading your events...</p>
      </div>
    );
  }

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
              className="btn bg-[#FDFCF8] border border-[#E3DBCC] hover:bg-[#F3F0E9] hover:border-[#101010] text-[#101010] hover:text-[#101010] rounded-2xl font-semibold gap-2 shadow-none touch-active"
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

  // If loading event details (or switching to an uncached event)
  if (!currentEventData || (detailsLoading && currentEventData?.event?.id !== selectedEventId)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <span className="loading loading-spinner loading-lg text-[#141414]"></span>
        <p className="mt-3 text-sm text-[#5E5A52]">Loading operational command center...</p>
      </div>
    );
  }

  const { event, health } = currentEventData;
  const stats = health?.stats || {};
  const departmentStats = health?.departmentStats || [];
  const criticalIssues = health?.criticalIssues || [];
  const upcomingDeadlines = health?.upcomingDeadlines || [];

  const cleanHealthLabel = (health?.healthLabel || (health?.healthStatus === 'CRITICAL' ? 'Critical' : health?.healthStatus === 'ATTENTION_NEEDED' ? 'Attention needed' : 'On track'))
    .replace(/^[^\w\s]+\s*/, '')
    .trim();

  const statusDotClass = health?.healthStatus === 'CRITICAL'
    ? 'bg-[#E11D48] shadow-[0_0_0_4px_rgba(225,29,72,0.22)]'
    : health?.healthStatus === 'ATTENTION_NEEDED'
      ? 'bg-[#F5A524] shadow-[0_0_0_4px_rgba(245,165,36,0.18)]'
      : 'bg-[#2F8F5B] shadow-[0_0_0_4px_rgba(47,143,91,0.2)]';

  return (
    <div className="creator-dash max-w-[1120px] mx-auto space-y-4 pb-24 text-left">

      {/* 1. Editorial Obsidian Hero Banner */}
      <section className="bg-[#141414] text-[#F7F5F1] rounded-[24px] p-6 sm:px-9 sm:py-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between gap-6 items-start">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs text-[#A8A296] mb-3.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotClass}`}></span>
              <span>Organizer command · {cleanHealthLabel}</span>
            </div>

            <h1 className="creator-font-display font-bold text-[clamp(34px,5.5vw,56px)] leading-none tracking-[-0.03em] text-[#F7F5F1] break-words">
              {event.name}
            </h1>

            <p className="text-[#A8A296] max-w-[380px] mt-3 text-sm leading-relaxed">
              {event.description || 'Department health, task progress and critical issues, all in one place.'}
            </p>
          </div>

          {/* Action Pill Buttons */}
          <div className="flex flex-wrap gap-2 lg:max-w-[460px] lg:justify-end">
            <button
              onClick={() => setIsTaskModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full border border-[#F5A524] bg-[#F5A524] hover:bg-[#ffb83d] hover:border-[#ffb83d] text-[#1a1200] font-semibold text-[13px] transition-colors touch-active"
            >
              <Plus size={15} /> Add task
            </button>

            {event.status === 'COMPLETED' ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full border border-[#2C2A26] bg-[#26241f] text-[#F7F5F1] font-medium text-[13px]">
                <CheckCircle2 size={15} className="text-[#2F8F5B]" /> Event completed
              </span>
            ) : (
              <button
                onClick={() => setIsCompleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full border border-[#2C2A26] bg-transparent hover:bg-[#26241f] hover:border-[#44413a] text-[#F7F5F1] font-medium text-[13px] transition-colors touch-active"
                title="Mark Event as Completed & schedule 3-month auto-deletion"
              >
                <CheckCircle2 size={15} /> Complete event
              </button>
            )}

            <button
              onClick={() => setIsRoleModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full border border-[#2C2A26] bg-transparent hover:bg-[#26241f] hover:border-[#44413a] text-[#F7F5F1] font-medium text-[13px] transition-colors touch-active"
            >
              <ShieldCheck size={15} /> Team & roles
            </button>

            <button
              onClick={() => setIsDeptModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full border border-[#2C2A26] bg-transparent hover:bg-[#26241f] hover:border-[#44413a] text-[#F7F5F1] font-medium text-[13px] transition-colors touch-active"
            >
              <Layers size={15} /> Add department
            </button>

            <button
              onClick={() => setIsEventModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full border border-[#F59E0B] bg-transparent hover:bg-[#F59E0B] hover:border-[#F59E0B] text-white hover:text-black font-medium text-[13px] transition-colors touch-active"
            >
              <Calendar size={15} /> New event
            </button>
          </div>
        </div>

        {/* 3-Month Data Retention Banner (Only shown when marked COMPLETED) */}
        {event.status === 'COMPLETED' && (
          <div className="mt-5 p-3.5 rounded-[14px] bg-[#F5A524]/10 border border-[#F5A524]/25 text-[#F6CE86] flex items-start gap-3">
            <AlertTriangle size={17} className="text-[#F5A524] shrink-0 mt-0.5" />
            <div className="text-[13px] space-y-0.5">
              <p className="font-semibold text-[#F7F5F1] flex items-center gap-2 flex-wrap">
                <span>Event finalized & completed</span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FBF0DA] text-[#8A5A00]">
                  3-Month Retention
                </span>
              </p>
              <p className="text-[#F6CE86]/90 leading-relaxed text-xs">
                All event tasks, proofs, chats, and records are scheduled for automatic permanent deletion on{' '}
                <strong className="text-[#F7F5F1] underline">
                  {event.scheduledDeletionAt
                    ? new Date(event.scheduledDeletionAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                    : 'in 3 months'}
                </strong>.
              </p>
            </div>
          </div>
        )}

        {/* Advisory Alert Strip */}
        <div className={`mt-7 flex items-center gap-2.5 px-4 py-3 rounded-[14px] text-[13px] ${health.healthStatus === 'CRITICAL'
            ? 'bg-[#8F2D20]/25 text-[#F2A99B]'
            : health.healthStatus === 'ATTENTION_NEEDED'
              ? 'bg-[#F5A524]/10 text-[#F6CE86]'
              : 'bg-[#2F8F5B]/15 text-[#A7F3D0]'
          }`}>
          {health.healthStatus === 'CRITICAL'
            ? <AlertOctagon size={16} className="shrink-0" />
            : <Sparkles size={16} className="shrink-0" />}
          <span>{health.healthMessage}</span>
        </div>
      </section>

      {/* 2. Unified Task Summary Stats Strip */}
      <section className="creator-stats" aria-label="Task summary">
        <div className="creator-stat">
          <span className="block text-xs text-[#5E5A52]">Overall progress</span>
          <b className="creator-font-display block text-[34px] leading-[1.1] font-bold tracking-[-0.02em] mt-1.5 mb-1 text-[#141414]">
            {health.overallProgress}%
          </b>
          <div className="h-1 rounded-[2px] bg-[#F1EEE8] mt-2.5 overflow-hidden">
            <i
              className="block h-full bg-[#141414] transition-all duration-300"
              style={{ width: `${health.overallProgress || 0}%` }}
            ></i>
          </div>
        </div>

        <div className="creator-stat">
          <span className="block text-xs text-[#5E5A52]">Completed</span>
          <b className="creator-font-display block text-[34px] leading-[1.1] font-bold tracking-[-0.02em] mt-1.5 mb-1 text-[#141414]">
            {stats.completed || 0}
          </b>
          <small className="text-xs text-[#948F84]">of {stats.total || 0} tasks</small>
        </div>

        <div className="creator-stat">
          <span className="block text-xs text-[#5E5A52]">In progress</span>
          <b className="creator-font-display block text-[34px] leading-[1.1] font-bold tracking-[-0.02em] mt-1.5 mb-1 text-[#141414]">
            {stats.inProgress || 0}
          </b>
          <small className="text-xs text-[#948F84]">actively working</small>
        </div>

        <div className="creator-stat">
          <span className="block text-xs text-[#5E5A52]">Overdue</span>
          <b className={`creator-font-display block text-[34px] leading-[1.1] font-bold tracking-[-0.02em] mt-1.5 mb-1 ${(stats.overdue || 0) > 0 ? 'text-[#8A5A00]' : 'text-[#141414]'}`}>
            {stats.overdue || 0}
          </b>
          <small className="text-xs text-[#948F84]">past target deadline</small>
        </div>

        <div className="creator-stat">
          <span className="block text-xs text-[#5E5A52]">Blocked</span>
          <b className={`creator-font-display block text-[34px] leading-[1.1] font-bold tracking-[-0.02em] mt-1.5 mb-1 ${(stats.blocked || 0) > 0 ? 'text-[#8F2D20]' : 'text-[#141414]'}`}>
            {stats.blocked || 0}
          </b>
          <small className="text-xs text-[#948F84]">stopped by problems</small>
        </div>

        <div className="creator-stat">
          <span className="block text-xs text-[#5E5A52]">Escalated</span>
          <b className={`creator-font-display block text-[34px] leading-[1.1] font-bold tracking-[-0.02em] mt-1.5 mb-1 ${criticalIssues.length > 0 ? 'text-[#8F2D20]' : 'text-[#141414]'}`}>
            {criticalIssues.length}
          </b>
          <small className="text-xs text-[#948F84]">needs creator sign-off</small>
        </div>
      </section>

      {/* 3. Main Asymmetric 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-4 items-start">

        {/* Left Column: Critical Issues + Departments */}
        <div className="grid gap-4">

          {/* Critical Issues */}
          <section className="bg-white border border-[#E6E1D8] rounded-[20px] p-6">
            <div className="flex justify-between items-baseline gap-3 mb-[18px]">
              <div>
                <h2 className="creator-font-display font-semibold text-[19px] leading-[1.2] tracking-[-0.01em] text-[#141414]">
                  Critical issues
                </h2>
                <p className="text-[13px] text-[#5E5A52] mt-[3px]">
                  Problems escalated by team leaders that need your guidance.
                </p>
              </div>
              <span className={`text-xs whitespace-nowrap font-medium ${criticalIssues.length > 0 ? 'text-[#8F2D20] font-semibold' : 'text-[#948F84]'}`}>
                {criticalIssues.length} active
              </span>
            </div>

            {criticalIssues.length === 0 ? (
              <div className="bg-[#F1EEE8] rounded-[14px] py-8 px-5 text-center">
                <CheckCircle2 size={28} className="text-[#2F8F5B] mx-auto mb-2" />
                <b className="block font-semibold text-[#141414] text-sm">No unresolved critical issues</b>
                <span className="text-[13px] text-[#5E5A52]">
                  All department tasks are progressing without escalations.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {criticalIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 rounded-[16px] bg-[#F1EEE8] border border-transparent hover:border-[#E6E1D8] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#8F2D20] text-[#F7F5F1]">
                          Escalated
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white border border-[#E6E1D8] text-[#141414]">
                          {issue.category}
                        </span>
                        <span className="text-xs text-[#5E5A52]">
                          Dept: <strong className="text-[#141414] font-semibold">{issue.departmentName || 'Department'}</strong>
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm text-[#141414] mt-1">{issue.title}</h3>
                      <p className="text-xs text-[#5E5A52] line-clamp-1">{issue.description}</p>
                    </div>

                    <button
                      onClick={() => openIssueChat(issue.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141414] hover:bg-[#26241f] text-[#F7F5F1] font-semibold text-xs shrink-0 transition-colors touch-active"
                    >
                      <MessageSquare size={14} />
                      Open escalation chat
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Departments */}
          <section className="bg-white border border-[#E6E1D8] rounded-[20px] p-6">
            <div className="flex justify-between items-baseline gap-3 mb-[18px]">
              <div>
                <h2 className="creator-font-display font-semibold text-[19px] leading-[1.2] tracking-[-0.01em] text-[#141414]">
                  Departments
                </h2>
                <p className="text-[13px] text-[#5E5A52] mt-[3px]">
                  Live progress across the event.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs text-[#948F84] whitespace-nowrap">
                  {departmentStats.length} {departmentStats.length === 1 ? 'department' : 'departments'}
                </span>
                <button
                  onClick={() => setIsDeptModalOpen(true)}
                  className="inline-flex items-center gap-1.5 border border-[#E6E1D8] rounded-full px-3 py-[5px] text-xs font-medium text-[#141414] bg-transparent hover:bg-[#F1EEE8] transition-colors"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
            </div>

            {departmentStats.length === 0 ? (
              <div className="bg-[#F1EEE8] rounded-[14px] py-8 px-5 text-center space-y-2">
                <Layers size={28} className="mx-auto text-[#948F84]" />
                <b className="block font-semibold text-[#141414] text-sm">No departments configured</b>
                <span className="block text-[13px] text-[#5E5A52]">
                  Click "Add" to create your operational teams.
                </span>
                <button
                  onClick={() => setIsDeptModalOpen(true)}
                  className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-2 rounded-full bg-[#141414] hover:bg-[#26241f] text-[#F7F5F1] text-xs font-semibold transition-colors"
                >
                  <Plus size={13} /> Create department
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
                {departmentStats.map((dept) => (
                  <article key={dept.id} className="bg-[#F1EEE8] rounded-[16px] p-[18px]">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <b className="creator-font-display font-semibold text-[15px] text-[#141414] block truncate">
                          {dept.name}
                        </b>
                        <div className="text-xs text-[#948F84] mt-0.5 truncate">
                          Leader: {dept.leader ? dept.leader.name : 'Unassigned'}
                        </div>
                      </div>
                      <span className="creator-font-display font-bold text-[22px] leading-none text-[#141414] shrink-0">
                        {dept.progress}%
                      </span>
                    </div>

                    <div className="h-1 rounded-[2px] bg-[#E6E1D8] mt-4 mb-3 overflow-hidden">
                      <i
                        className="block h-full bg-[#141414] transition-all duration-300"
                        style={{ width: `${dept.progress || 0}%` }}
                      ></i>
                    </div>

                    <div className="flex justify-between items-center text-xs text-[#5E5A52] gap-2">
                      <span>{dept.completedTasks}/{dept.totalTasks} tasks</span>
                      <div className="flex items-center gap-2">
                        {dept.openIssuesCount > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#8F2D20] text-[#F7F5F1]">
                            {dept.openIssuesCount} {dept.openIssuesCount === 1 ? 'issue' : 'issues'}
                          </span>
                        )}
                        <span>{dept.membersCount} {dept.membersCount === 1 ? 'worker' : 'workers'}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

        </div>

        {/* Right Column: Upcoming Deadlines + Activity */}
        <div className="grid gap-4">

          {/* Upcoming Deadlines */}
          <section className="bg-white border border-[#E6E1D8] rounded-[20px] p-6">
            <div className="flex justify-between items-baseline gap-3 mb-[18px]">
              <h2 className="creator-font-display font-semibold text-[19px] leading-[1.2] tracking-[-0.01em] text-[#141414]">
                Upcoming deadlines
              </h2>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p className="text-[13px] text-[#948F84] py-4 text-center">No active upcoming deadlines.</p>
            ) : (
              <div className="grid gap-1">
                {upcomingDeadlines.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`py-3 ${idx === 0 ? 'pt-0' : 'border-t border-[#E6E1D8]'} ${idx === upcomingDeadlines.length - 1 ? 'pb-0' : ''}`}
                  >
                    <div className="flex justify-between gap-3 items-baseline">
                      <b className="font-semibold text-[13px] text-[#141414] truncate">{item.title}</b>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${item.status === 'OVERDUE'
                            ? 'bg-[#FBF0DA] text-[#8A5A00]'
                            : 'bg-[#F1EEE8] text-[#5E5A52]'
                          }`}
                      >
                        {item.status === 'OVERDUE' ? 'Overdue' : item.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-[#948F84] mt-[3px]">
                      <span>{item.departmentName}</span>
                      <span>
                        {new Date(item.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity Log */}
          <section className="bg-white border border-[#E6E1D8] rounded-[20px] p-6">
            <div className="flex justify-between items-baseline gap-3 mb-[18px]">
              <h2 className="creator-font-display font-semibold text-[19px] leading-[1.2] tracking-[-0.01em] text-[#141414]">
                Activity
              </h2>
              <span className="text-xs text-[#948F84] whitespace-nowrap">Live</span>
            </div>

            {activities.length === 0 ? (
              <p className="text-[13px] text-[#948F84] py-4 text-center">No activity recorded yet.</p>
            ) : (
              <ul className="creator-log">
                {activities.map((act, idx) => (
                  <li key={act.id} className={idx === 0 ? 'hl' : ''}>
                    <div className="flex justify-between items-baseline gap-2 text-xs">
                      <b className="font-semibold text-[13px] text-[#141414] truncate">{act.userName}</b>
                      <time className="text-[#948F84] shrink-0">
                        {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </time>
                    </div>
                    <p className="text-[13px] text-[#5E5A52] mt-0.5 leading-snug">{act.details}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

        </div>

      </div>

      {/* Modals */}
      <CreateEventModal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} />
      <AddDepartmentModal isOpen={isDeptModalOpen} onClose={() => setIsDeptModalOpen(false)} />
      <CreateTaskModal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} />
      <UserRoleManagementModal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} />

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
