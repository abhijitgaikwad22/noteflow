import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Bell, Calendar, Clock, Check } from 'lucide-react';

export interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSetReminder: (timestamp: number | null) => void;
  currentReminder?: number | null;
}

export const ReminderModal: React.FC<ReminderModalProps> = ({
  isOpen,
  onClose,
  onSetReminder,
  currentReminder,
}) => {
  const [date, setDate] = useState(() => {
    if (currentReminder) {
      return new Date(currentReminder).toISOString().split('T')[0];
    }
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });

  const [time, setTime] = useState('08:00');

  if (!isOpen) return null;

  const handleSave = () => {
    if (!date) return;
    const datetimeStr = `${date}T${time}:00`;
    const timestamp = new Date(datetimeStr).getTime();
    onSetReminder(timestamp);
    onClose();
  };

  const handleRemove = () => {
    onSetReminder(null);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-sm bg-[#0A0A0A] border border-[#262626] rounded-2xl p-5 shadow-2xl relative text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1F1F1F]">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Bell size={18} />
              <span>Remind Me</span>
            </div>
            <button onClick={onClose} className="p-1 text-[#737373] hover:text-white rounded-full">
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-col gap-3 mb-6">
            {/* Date Input */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#A3A3A3] flex items-center gap-1.5">
                <Calendar size={14} />
                <span>Select Date</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-[#141414] border border-[#262626] rounded-xl p-2.5 text-xs text-white outline-none focus:border-white/40"
              />
            </div>

            {/* Time Input */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#A3A3A3] flex items-center gap-1.5">
                <Clock size={14} />
                <span>Select Time</span>
              </label>
              <input
                type="time"
                value={time}
                onChange={e => setTime(e.target.value)}
                className="w-full bg-[#141414] border border-[#262626] rounded-xl p-2.5 text-xs text-white outline-none focus:border-white/40"
              />
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-[#1F1F1F]">
            {currentReminder ? (
              <button
                onClick={handleRemove}
                className="text-xs text-red-400 hover:text-red-300 font-medium"
              >
                Delete Reminder
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-xs text-[#737373] hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-1 px-4 py-1.5 bg-white text-black font-semibold text-xs rounded-xl hover:bg-neutral-200 transition-colors"
              >
                <Check size={14} />
                <span>Save</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ReminderModal;
