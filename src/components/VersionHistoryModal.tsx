import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, History, RotateCcw, Clock } from 'lucide-react';
import { NoteVersion } from '../App';

export interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  versions?: NoteVersion[];
  onRestoreVersion: (version: NoteVersion) => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
  isOpen,
  onClose,
  versions = [],
  onRestoreVersion,
}) => {
  if (!isOpen) return null;

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-2xl p-5 shadow-2xl relative flex flex-col max-h-[80vh] overflow-hidden text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1F1F1F]">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <History size={18} />
              <span>Version History</span>
            </div>
            <button onClick={onClose} className="p-1 text-[#737373] hover:text-white rounded-full">
              <X size={18} />
            </button>
          </div>

          {/* List of Revisions */}
          <div className="flex-1 overflow-y-auto pr-1 scrollbar-hide flex flex-col gap-3">
            {versions.length === 0 ? (
              <div className="py-12 text-center text-[#737373]">
                <Clock size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-xs">No previous versions saved for this note yet.</p>
              </div>
            ) : (
              versions.map((ver, idx) => (
                <div key={idx} className="p-3 bg-[#121212] border border-[#262626] rounded-xl flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#A3A3A3] font-medium flex items-center gap-1">
                      <Clock size={12} />
                      {formatDate(ver.timestamp)}
                    </span>
                    <button
                      onClick={() => {
                        onRestoreVersion(ver);
                        onClose();
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 bg-white/10 text-white hover:bg-white/20 text-xs rounded-lg transition-colors font-medium"
                    >
                      <RotateCcw size={12} />
                      <span>Restore</span>
                    </button>
                  </div>
                  <h4 className="text-xs font-semibold text-white">{ver.title || 'Untitled'}</h4>
                  <p className="text-xs text-[#737373] line-clamp-2 leading-relaxed">
                    {ver.content.replace(/<[^>]*>?/gm, '') || 'Empty note'}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-[#1F1F1F] flex justify-end">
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

export default VersionHistoryModal;
