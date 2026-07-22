import React, { useState, useRef, useEffect } from 'react';
import { CheckSquare, Palette, Image as ImageIcon, Pin, X, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChecklistItem } from '../App';

export interface QuickTakeNoteBarProps {
  onSaveNote: (note: {
    title: string;
    content: string;
    isPinned: boolean;
    color: string;
    labels: string[];
    type: 'text' | 'checklist';
    checklist: ChecklistItem[];
  }) => void;
  availableLabels: string[];
}

export const CARD_COLORS = [
  { id: 'default', label: 'Default', bg: 'bg-[#121212]', border: 'border-[#262626]', dot: '#262626' },
  { id: 'coral', label: 'Coral', bg: 'bg-[#3C1E1E]', border: 'border-[#5C2B2B]', dot: '#EC4899' },
  { id: 'amber', label: 'Amber', bg: 'bg-[#3D2E14]', border: 'border-[#5C451C]', dot: '#F59E0B' },
  { id: 'emerald', label: 'Emerald', bg: 'bg-[#193725]', border: 'border-[#255237]', dot: '#10B981' },
  { id: 'teal', label: 'Teal', bg: 'bg-[#183437]', border: 'border-[#234E53]', dot: '#14B8A6' },
  { id: 'indigo', label: 'Indigo', bg: 'bg-[#212846]', border: 'border-[#313B68]', dot: '#6366F1' },
  { id: 'violet', label: 'Violet', bg: 'bg-[#2D1F3F]', border: 'border-[#462F63]', dot: '#8B5CF6' },
  { id: 'rose', label: 'Rose', bg: 'bg-[#3B1D2A]', border: 'border-[#5A2C40]', dot: '#F43F5E' },
];

export const QuickTakeNoteBar: React.FC<QuickTakeNoteBarProps> = ({ onSaveNote, availableLabels }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [color, setColor] = useState('default');
  const [type, setType] = useState<'text' | 'checklist'>('text');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newCheckitem, setNewCheckitem] = useState('');
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showLabelPicker, setShowLabelPicker] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const currentColorObj = CARD_COLORS.find(c => c.id === color) || CARD_COLORS[0];

  const handleCloseAndSave = () => {
    if (title.trim() || content.trim() || checklist.length > 0) {
      onSaveNote({
        title,
        content,
        isPinned,
        color,
        labels: selectedLabels,
        type,
        checklist,
      });
    }
    // Reset bar state
    setTitle('');
    setContent('');
    setIsPinned(false);
    setColor('default');
    setType('text');
    setChecklist([]);
    setNewCheckitem('');
    setSelectedLabels([]);
    setIsExpanded(false);
    setShowColorPicker(false);
    setShowLabelPicker(false);
  };

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (isExpanded) {
          handleCloseAndSave();
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExpanded, title, content, checklist, isPinned, color, selectedLabels, type]);

  const addChecklistItem = () => {
    if (!newCheckitem.trim()) return;
    setChecklist(prev => [...prev, { id: crypto.randomUUID(), text: newCheckitem.trim(), isCompleted: false }]);
    setNewCheckitem('');
  };

  const toggleChecklistItem = (id: string) => {
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, isCompleted: !item.isCompleted } : item));
  };

  const removeChecklistItem = (id: string) => {
    setChecklist(prev => prev.filter(item => item.id !== id));
  };

  const toggleLabel = (lbl: string) => {
    setSelectedLabels(prev => prev.includes(lbl) ? prev.filter(l => l !== lbl) : [...prev, lbl]);
  };

  return (
    <div ref={containerRef} className="w-full max-w-2xl mx-auto mb-8 px-2 sm:px-0 relative z-20">
      <motion.div
        layout
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className={`w-full ${currentColorObj.bg} border ${currentColorObj.border} rounded-2xl shadow-xl transition-all overflow-hidden`}
      >
        {!isExpanded ? (
          /* Collapsed Google Keep Style Input Bar */
          <div
            onClick={() => setIsExpanded(true)}
            className="flex items-center justify-between px-5 py-3.5 cursor-text text-[#A3A3A3] hover:text-[#FAFAFA] transition-colors"
          >
            <span className="text-sm font-medium">Take a note...</span>
            <div className="flex items-center gap-2 text-[#737373]" onClick={e => e.stopPropagation()}>
              <button
                onClick={() => {
                  setType('checklist');
                  setIsExpanded(true);
                }}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-[#A3A3A3] hover:text-white"
                title="New list"
              >
                <CheckSquare size={18} />
              </button>
            </div>
          </div>
        ) : (
          /* Expanded Full Google Keep Note Composer */
          <div className="p-5 flex flex-col gap-3">
            {/* Title & Pin Bar */}
            <div className="flex items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-transparent text-base font-semibold text-[#FAFAFA] placeholder-[#737373] outline-none border-none"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setIsPinned(!isPinned)}
                className={`p-2 rounded-full transition-colors flex-shrink-0 ${isPinned ? 'bg-white/20 text-white' : 'text-[#737373] hover:text-white hover:bg-white/10'}`}
                title={isPinned ? 'Unpin note' : 'Pin note'}
              >
                <Pin size={18} className={isPinned ? 'fill-current' : ''} />
              </button>
            </div>

            {/* Content or Checklist Editor */}
            {type === 'text' ? (
              <textarea
                placeholder="Take a note..."
                value={content}
                onChange={e => setContent(e.target.value)}
                rows={3}
                className="w-full bg-transparent text-sm text-[#EDEDED] placeholder-[#737373] outline-none border-none resize-none leading-relaxed"
              />
            ) : (
              <div className="flex flex-col gap-2 py-1">
                {checklist.map(item => (
                  <div key={item.id} className="flex items-center gap-2 group">
                    <input
                      type="checkbox"
                      checked={item.isCompleted}
                      onChange={() => toggleChecklistItem(item.id)}
                      className="w-4 h-4 rounded border-neutral-600 accent-indigo-500 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={item.text}
                      onChange={e => {
                        const newText = e.target.value;
                        setChecklist(prev => prev.map(i => i.id === item.id ? { ...i, text: newText } : i));
                      }}
                      className={`flex-1 bg-transparent text-sm text-[#FAFAFA] outline-none ${item.isCompleted ? 'line-through opacity-50' : ''}`}
                    />
                    <button
                      onClick={() => removeChecklistItem(item.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-[#737373] hover:text-red-400"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-[#737373] font-bold px-1">+</span>
                  <input
                    type="text"
                    placeholder="List item"
                    value={newCheckitem}
                    onChange={e => setNewCheckitem(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addChecklistItem();
                      }
                    }}
                    className="flex-1 bg-transparent text-sm text-[#A3A3A3] placeholder-[#737373] outline-none"
                  />
                  {newCheckitem && (
                    <button onClick={addChecklistItem} className="text-xs font-semibold text-white px-2 py-1 bg-white/10 rounded">
                      Add
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Selected Label Tags */}
            {selectedLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedLabels.map(lbl => (
                  <span key={lbl} className="px-2 py-0.5 bg-white/10 rounded-md text-[11px] text-[#EDEDED] flex items-center gap-1">
                    {lbl}
                    <X size={10} className="cursor-pointer hover:text-red-400" onClick={() => toggleLabel(lbl)} />
                  </span>
                ))}
              </div>
            )}

            {/* Toolbar Footer Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <div className="flex items-center gap-1 relative">
                {/* Palette button */}
                <button
                  type="button"
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="p-2 text-[#A3A3A3] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  title="Background color"
                >
                  <Palette size={16} />
                </button>

                {/* Color Picker Dropdown */}
                {showColorPicker && (
                  <div className="absolute left-0 bottom-10 z-30 p-2 bg-[#171717] border border-[#262626] rounded-xl shadow-2xl flex items-center gap-1.5">
                    {CARD_COLORS.map(c => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setColor(c.id);
                          setShowColorPicker(false);
                        }}
                        className={`w-6 h-6 rounded-full border border-white/20 transition-transform ${c.id === color ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'}`}
                        style={{ backgroundColor: c.dot }}
                        title={c.label}
                      />
                    ))}
                  </div>
                )}

                {/* Checklist toggle */}
                <button
                  type="button"
                  onClick={() => setType(type === 'text' ? 'checklist' : 'text')}
                  className={`p-2 rounded-full hover:bg-white/10 transition-colors ${type === 'checklist' ? 'text-white bg-white/10' : 'text-[#A3A3A3] hover:text-white'}`}
                  title={type === 'checklist' ? 'Switch to text' : 'Switch to checklist'}
                >
                  <CheckSquare size={16} />
                </button>

                {/* Label button */}
                {availableLabels.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowLabelPicker(!showLabelPicker)}
                      className="p-2 text-[#A3A3A3] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                      title="Add label"
                    >
                      <Tag size={16} />
                    </button>

                    {showLabelPicker && (
                      <div className="absolute left-0 bottom-10 z-30 p-2 bg-[#171717] border border-[#262626] rounded-xl shadow-2xl flex flex-col gap-1 min-w-[140px]">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] px-2 py-1">Labels</span>
                        {availableLabels.map(lbl => (
                          <label key={lbl} className="flex items-center gap-2 px-2 py-1 text-xs text-[#FAFAFA] hover:bg-white/10 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedLabels.includes(lbl)}
                              onChange={() => toggleLabel(lbl)}
                              className="rounded border-neutral-600"
                            />
                            <span>{lbl}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Close & Save Button */}
              <button
                type="button"
                onClick={handleCloseAndSave}
                className="px-4 py-1.5 bg-white text-black font-semibold text-xs rounded-lg hover:bg-neutral-200 transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default QuickTakeNoteBar;
