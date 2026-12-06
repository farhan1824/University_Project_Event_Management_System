import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import { useEvent } from '../context/EventContext';
import { Calendar, MapPin, X, Plus, Sparkles } from 'lucide-react';

export const CreateEventModal = ({ isOpen, onClose }) => {
  const { loadEvents, switchEvent } = useEvent();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setLocation('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setSubmitting(true);
      const res = await eventAPI.create({
        name: name.trim(),
        description: description.trim(),
        location: location.trim() || 'Central Venue',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000).toISOString()
      });

      if (res.data.success) {
        setName('');
        setDescription('');
        setLocation('');
        await loadEvents();
        switchEvent(res.data.data.id);
        onClose();
      }
    } catch (err) {
      console.error('Failed to create event:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-[#E6E1D8] rounded-3xl w-full max-w-md shadow-modal p-5 sm:p-6 animate-in zoom-in-95 duration-150 text-left">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E6E1D8]">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#FBF0DA] text-[#8A5A00] border border-[#F5A524]/30">
              <Calendar size={22} />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-[#141414]">Create New Event</h3>
              <p className="text-xs text-[#5E5A52]">Launch a new event command center</p>
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-circle btn-sm text-[#948F84] hover:text-[#141414] hover:bg-[#F1EEE8]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="label-text font-bold text-xs uppercase tracking-wider text-[#5E5A52] mb-1 block">
              Event Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Annual Tech Symposium 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input input-bordered input-sm sm:input-md w-full bg-[#F1EEE8] focus:bg-white rounded-xl border-[#E6E1D8] focus:border-[#141414] focus:outline-none text-[#141414] placeholder:text-[#948F84]"
            />
          </div>

          <div>
            <label className="label-text font-bold text-xs uppercase tracking-wider text-[#5E5A52] mb-1 flex items-center gap-1">
              <MapPin size={13} className="text-[#8A5A00]" /> Location / Venue
            </label>
            <input
              type="text"
              placeholder="e.g. University Main Auditorium & Grounds"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input input-bordered input-sm sm:input-md w-full bg-[#F1EEE8] focus:bg-white rounded-xl border-[#E6E1D8] focus:border-[#141414] focus:outline-none text-[#141414] placeholder:text-[#948F84]"
            />
          </div>

          <div>
            <label className="label-text font-bold text-xs uppercase tracking-wider text-[#5E5A52] mb-1 block">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Brief summary of the event schedule and goals..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="textarea textarea-bordered w-full bg-[#F1EEE8] focus:bg-white rounded-xl text-xs border-[#E6E1D8] focus:border-[#141414] focus:outline-none text-[#141414] placeholder:text-[#948F84]"
            ></textarea>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E6E1D8] pb-safe">
            <button type="button" onClick={onClose} className="btn btn-sm btn-ghost text-[#5E5A52] hover:text-[#141414] hover:bg-[#F1EEE8] rounded-full">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="btn btn-sm bg-[#141414] hover:bg-[#26241f] text-[#F7F5F1] disabled:bg-[#E6E1D8] disabled:text-[#948F84] font-semibold rounded-full shadow-sm px-5 border-none touch-active"
            >
              {submitting ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                'Launch Event'
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

export default CreateEventModal;
