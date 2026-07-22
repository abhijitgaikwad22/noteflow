import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Tag, Trash2, Check } from 'lucide-react';

export interface EditLabelsModalProps {
  isOpen: boolean;
  onClose: () => void;
  labels: string[];
  onCreateLabel: (name: string) => void;
  onDeleteLabel: (name: string) => void;
}

export const EditLabelsModal: React.FC<EditLabelsModalProps> = ({
  isOpen,
  onClose,
  labels,
  onCreateLabel,
  onDeleteLabel,
}) => {
  const [newLabel, setNewLabel] = useState('');

  if (!isOpen) return null;

  const handleAdd = () => {
    if (newLabel.trim() && !labels.includes(newLabel.trim())) {
      onCreateLabel(newLabel.trim());
      setNewLabel('');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="w-full max-w-sm bg-[#0A0A0A] border border-[#262626] rounded-2xl p-6 shadow-2xl relative text-left"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#FAFAFA] tracking-tight">Edit Labels</h3>
            <button onClick={onClose} className="text-[#737373] hover:text-[#FAFAFA] p-1">
              <X size={18} />
            </button>
          </div>

          {/* Add Label Input */}
          <div className="flex items-center gap-2 mb-4 p-2 bg-[#121212] border border-[#262626] rounded-xl focus-within:border-white/40 transition-colors">
            <Tag size={16} className="text-[#737373]" />
            <input
              type="text"
              placeholder="Create new label..."
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="flex-1 bg-transparent text-sm text-[#FAFAFA] placeholder-[#737373] outline-none"
            />
            {newLabel.trim() && (
              <button onClick={handleAdd} className="p-1 text-white hover:bg-white/10 rounded">
                <Check size={16} />
              </button>
            )}
          </div>

          {/* Existing Labels List */}
          <div className="flex flex-col gap-1 max-h-60 overflow-y-auto pr-1 scrollbar-hide mb-6">
            {labels.length === 0 ? (
              <p className="text-xs text-[#737373] text-center py-4">No custom labels yet.</p>
            ) : (
              labels.map(lbl => (
                <div key={lbl} className="flex items-center justify-between p-2 hover:bg-[#171717] rounded-lg transition-colors group">
                  <div className="flex items-center gap-2 text-sm text-[#EDEDED]">
                    <Tag size={14} className="text-[#737373]" />
                    <span>{lbl}</span>
                  </div>
                  <button
                    onClick={() => onDeleteLabel(lbl)}
                    className="p-1 text-[#737373] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete label"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-white text-black font-semibold text-xs rounded-xl hover:bg-neutral-200 transition-colors"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default EditLabelsModal;
