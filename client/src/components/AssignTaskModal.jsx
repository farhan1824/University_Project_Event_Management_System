import React, { useState, useEffect } from 'react';
import { taskAPI, departmentAPI, authAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useEvent } from '../context/EventContext';
import { User, Check, X, Search, Phone, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';

export const AssignTaskModal = ({ isOpen, onClose, task, departmentId, onAssigned }) => {
  const { selectedEventId, refreshEventData } = useEvent();
  const { socket } = useSocket();

  const [deptMembers, setDeptMembers] = useState([]);
  const [allWorkers, setAllWorkers] = useState([]);
  const [activeTab, setActiveTab] = useState('dept'); // 'dept' or 'all'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigningId, setAssigningId] = useState(null);

  useEffect(() => {
    if (isOpen && task) {
      loadWorkers();
    }
  }, [isOpen, task, departmentId]);

  const loadWorkers = async () => {
    try {
      setLoading(true);
      const targetDeptId = departmentId || task?.departmentId;

      // Load department members (strictly only WORKERs)
      if (targetDeptId) {
        const deptRes = await departmentAPI.getById(targetDeptId);
        if (deptRes.data.success) {
          const members = deptRes.data.data.members || [];
          setDeptMembers(members.filter(m => m.role === 'WORKER'));
        }
      }

      // Load all registered workers (strictly only WORKER role)
      const usersRes = await authAPI.getUsers();
      if (usersRes.data.success) {
        setAllWorkers(usersRes.data.data.filter(u => u.role === 'WORKER'));
      }
    } catch (e) {
      console.error('Failed to load workers for assignment', e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !task) return null;

  const currentAssigneeId = task.assignedTo?._id || task.assignedTo?.id || task.assignedTo;

  const handleAssign = async (workerId) => {
    try {
      setAssigningId(workerId || 'unassigned');
      const res = await taskAPI.update(task.id, {
        assignedTo: workerId || null
      });

      if (res.data.success) {
        if (socket) {
          socket.emit('broadcast_task_update', {
            eventId: selectedEventId,
            task: res.data.data,
            updatedBy: 'Team Leader'
          });
        }
        refreshEventData();
        if (onAssigned) onAssigned(res.data.data);
        onClose();
      }
    } catch (e) {
      console.error('Failed to assign task', e);
    } finally {
      setAssigningId(null);
    }
  };

  const listToShow = activeTab === 'dept' ? deptMembers : allWorkers;
  const filteredList = listToShow.filter(w =>
    (w.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (w.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (w.phone || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-[#E6E1D8] rounded-3xl w-full max-w-md shadow-modal p-5 sm:p-6 flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150 text-left">

        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E6E1D8]">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#FBF0DA] text-[#8A5A00] border border-[#F5A524]/30">
              <UserCheck size={22} />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-[#141414]">
                Assign Worker to Task
              </h3>
              <p className="text-xs text-[#5E5A52] truncate max-w-[240px]">
                {task.title}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-circle btn-sm text-[#948F84] hover:text-[#141414] hover:bg-[#F1EEE8]">
            <X size={18} />
          </button>
        </div>

        {/* Source Switch Tabs */}
        <div className="flex bg-[#F1EEE8] p-1 rounded-2xl border border-[#E6E1D8] mt-4 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('dept')}
            className={`flex-1 py-1.5 font-bold rounded-xl transition-all ${activeTab === 'dept' ? 'bg-white text-[#141414] shadow-xs' : 'text-[#5E5A52] hover:text-[#141414]'
              }`}
          >
            Dept Roster ({deptMembers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex-1 py-1.5 font-bold rounded-xl transition-all ${activeTab === 'all' ? 'bg-white text-[#141414] shadow-xs' : 'text-[#5E5A52] hover:text-[#141414]'
              }`}
          >
            All Workers ({allWorkers.length})
          </button>
        </div>

        {/* Search input */}
        <div className="relative mt-3">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#948F84]" />
          <input
            type="text"
            placeholder="Search workers by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input input-sm w-full pl-9 bg-[#F1EEE8] focus:bg-white rounded-xl border-[#E6E1D8] focus:border-[#141414] focus:outline-none text-xs text-[#141414] placeholder:text-[#948F84]"
          />
        </div>

        {/* Workers List */}
        <div className="flex-1 overflow-y-auto space-y-2 mt-3 pr-1 max-h-64">

          {/* Unassign Option */}
          <button
            onClick={() => handleAssign(null)}
            disabled={assigningId !== null}
            className={`w-full p-2.5 rounded-2xl border text-left flex items-center justify-between text-xs transition-all touch-active ${!currentAssigneeId ? 'bg-[#FBF0DA] border-[#F5A524]/40 text-[#8A5A00] font-bold' : 'bg-[#F1EEE8] border-[#E6E1D8] hover:bg-[#EAE4D9] text-[#5E5A52]'
              }`}
          >
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#E6E1D8] flex items-center justify-center text-[#5E5A52] font-bold text-xs">
                ∅
              </div>
              <div>
                <span className="font-semibold block">Leave Unassigned</span>
                <span className="text-[10px] text-[#948F84]">Task will be placed in open queue</span>
              </div>
            </div>
            {!currentAssigneeId && <Check size={16} className="text-[#8A5A00] font-bold" />}
          </button>

          {loading ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-sm text-[#141414]"></span>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#948F84]">
              No workers found matching "{search}".
            </div>
          ) : (
            filteredList.map((worker) => {
              const isAssigned = String(currentAssigneeId) === String(worker.id);
              const isProcessing = assigningId === worker.id;

              return (
                <button
                  key={worker.id}
                  onClick={() => handleAssign(worker.id)}
                  disabled={assigningId !== null}
                  className={`w-full p-2.5 rounded-2xl border text-left flex items-center justify-between text-xs transition-all touch-active ${isAssigned
                      ? 'bg-[#FBF0DA]/60 border-[#F5A524]/50 shadow-xs'
                      : 'bg-white border-[#E6E1D8] hover:border-[#141414]/30 hover:bg-[#F1EEE8]'
                    }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="avatar">
                      <div className="w-8 h-8 rounded-full ring-1 ring-[#E6E1D8]">
                        <img src={worker.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${worker.name}`} alt={worker.name} />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[#141414] truncate flex items-center gap-1.5">
                        <span>{worker.name}</span>
                        {isAssigned && (
                          <span className="badge badge-xs bg-[#141414] text-[#F7F5F1] border-none font-bold">CURRENT</span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-[#5E5A52] truncate">{worker.phone || 'Ground Worker'}</div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isProcessing ? (
                      <span className="loading loading-spinner loading-xs text-[#141414]"></span>
                    ) : isAssigned ? (
                      <div className="w-6 h-6 rounded-full bg-[#141414] text-[#F7F5F1] flex items-center justify-center">
                        <Check size={14} />
                      </div>
                    ) : (
                      <span className="btn btn-xs bg-[#F1EEE8] hover:bg-[#141414] text-[#141414] hover:text-[#F7F5F1] rounded-full border border-[#E6E1D8] text-[11px] px-3">
                        Assign
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-3 border-t border-[#E6E1D8] mt-3 pb-safe">
          <button onClick={onClose} className="btn btn-sm btn-ghost text-[#5E5A52] hover:text-[#141414] hover:bg-[#F1EEE8] rounded-full">
            Close
          </button>
        </div>

      </div>
    </div>
  );
};

export default AssignTaskModal;
