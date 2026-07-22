import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Pin, Palette, Archive, Trash2, X, CheckSquare, Tag, MoreVertical, 
  Copy, Bell, UserPlus, Image as ImageIcon, Check, Paintbrush, 
  History, FileText, Sparkles 
} from 'lucide-react';
import { Note, ChecklistItem } from '../App';
import { CARD_COLORS } from './QuickTakeNoteBar';
import RichTextEditor from './RichTextEditor';

export interface NoteEditModalProps {
  note: Note | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Note>) => void;
  onTrash: (id: string) => void;
  onArchive: (id: string) => void;
  onDuplicate?: (note: Note) => void;
  onOpenDrawing?: (note: Note) => void;
  onOpenReminder?: (note: Note) => void;
  onOpenVersionHistory?: (note: Note) => void;
  onGrabImageText?: (note: Note) => void;
  onExportDoc?: (note: Note) => void;
  availableLabels: string[];
}

export const NoteEditModal: React.FC<NoteEditModalProps> = ({
  note,
  isOpen,
  onClose,
  onUpdate,
  onTrash,
  onArchive,
  onDuplicate,
  onOpenDrawing,
  onOpenReminder,
  onOpenVersionHistory,
  onGrabImageText,
  onExportDoc,
  availableLabels,
}) => {
  if (!isOpen || !note) return null;

  const [title, setTitle] = useState(note.title || '');
  const [content, setContent] = useState(note.content || '');
  const [color, setColor] = useState(note.color || 'default');
  const [isPinned, setIsPinned] = useState(note.isPinned || false);
  const [type, setType] = useState<'text' | 'checklist'>(note.type || 'text');
  const [checklist, setChecklist] = useState<ChecklistItem[]>(note.checklist || []);
  const [newCheckitem, setNewCheckitem] = useState('');
  const [selectedLabels, setSelectedLabels] = useState<string[]>(note.labels || []);
  
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showLabelPicker, setShowLabelPicker] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const colorObj = CARD_COLORS.find(c => c.id === color) || CARD_COLORS[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
        setShowLabelPicker(false);
        setShowColorPicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSaveAndClose = () => {
    onUpdate(note.id, {
      title,
      content,
      color,
      isPinned,
      type,
      checklist,
      labels: selectedLabels,
      updatedAt: Date.now(),
    });
    onClose();
  };

  const toggleChecklistItem = (itemId: string) => {
    setChecklist(prev => prev.map(item => item.id === itemId ? { ...item, isCompleted: !item.isCompleted } : item));
  };

  const addChecklistItem = () => {
    if (!newCheckitem.trim()) return;
    setChecklist(prev => [...prev, { id: crypto.randomUUID(), text: newCheckitem.trim(), isCompleted: false }]);
    setNewCheckitem('');
  };

  const removeChecklistItem = (itemId: string) => {
    setChecklist(prev => prev.filter(item => item.id !== itemId));
  };

  const toggleLabel = (lbl: string) => {
    setSelectedLabels(prev => prev.includes(lbl) ? prev.filter(l => l !== lbl) : [...prev, lbl]);
  };

  const handleCopyText = () => {
    const textToCopy = `${title}\n\n${content.replace(/<[^>]*>?/gm, '')}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setShowMoreMenu(false);
  };

  const handleToggleChecklistType = () => {
    if (type === 'text') {
      const lines = content.replace(/<[^>]*>?/gm, '\n').split('\n').filter(l => l.trim().length > 0);
      const items: ChecklistItem[] = lines.map(l => ({ id: crypto.randomUUID(), text: l.trim(), isCompleted: false }));
      setChecklist(items);
      setType('checklist');
    } else {
      const text = checklist.map(i => i.text).join('\n');
      setContent(text);
      setType('text');
    }
    setShowMoreMenu(false);
  };

  const formatDateLabel = (timestamp: number) => {
    const d = new Date(timestamp);
    return `Edited ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`w-full max-w-2xl ${colorObj.bg} border ${colorObj.border} rounded-2xl p-6 shadow-2xl relative text-left flex flex-col max-h-[85vh] overflow-hidden`}
        >
          {/* Header Title & Pin */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <input
              type="text"
              placeholder="Title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full bg-transparent text-xl font-bold text-[#FAFAFA] placeholder-[#737373] outline-none border-none tracking-tight"
            />
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={() => setIsPinned(!isPinned)}
                className={`p-2 rounded-full transition-colors ${isPinned ? 'bg-white/20 text-white' : 'text-[#737373] hover:text-white hover:bg-white/10'}`}
                title={isPinned ? 'Unpin' : 'Pin'}
              >
                <Pin size={18} className={isPinned ? 'fill-current text-white' : ''} />
              </button>
              <button
                onClick={handleSaveAndClose}
                className="p-2 text-[#737373] hover:text-white hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Main Content Body */}
          <div className="flex-1 overflow-y-auto pr-1 scrollbar-hide py-2">
            {/* Optional Drawing Preview */}
            {note.drawing && (
              <div className="w-full h-44 mb-4 rounded-xl overflow-hidden bg-black/40 border border-white/10 flex items-center justify-center">
                <img src={note.drawing} alt="Drawing" className="w-full h-full object-contain" />
              </div>
            )}

            {type === 'checklist' ? (
              <div className="flex flex-col gap-2">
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
                        const val = e.target.value;
                        setChecklist(prev => prev.map(i => i.id === item.id ? { ...i, text: val } : i));
                      }}
                      className={`flex-1 bg-transparent text-sm text-[#FAFAFA] outline-none ${item.isCompleted ? 'line-through opacity-50' : ''}`}
                    />
                    <button onClick={() => removeChecklistItem(item.id)} className="p-1 text-[#737373] hover:text-red-400 opacity-0 group-hover:opacity-100">
                      <X size={14} />
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2 mt-2">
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
                    <button onClick={addChecklistItem} className="text-xs font-semibold text-white px-2.5 py-1 bg-white/10 rounded">
                      Add
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <RichTextEditor
                noteId={note.id}
                initialContent={content}
                onChange={setContent}
              />
            )}
          </div>

          {/* Labels Tags list & Edited Timestamp */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10 my-2">
            <div className="flex flex-wrap gap-1.5">
              {selectedLabels.map(lbl => (
                <span key={lbl} className="px-2.5 py-1 bg-white/10 rounded-md text-xs text-[#EDEDED] flex items-center gap-1.5">
                  {lbl}
                  <X size={12} className="cursor-pointer hover:text-red-400" onClick={() => toggleLabel(lbl)} />
                </span>
              ))}
            </div>
            <span className="text-xs text-[#737373] font-medium ml-auto">
              {formatDateLabel(note.updatedAt)}
            </span>
          </div>

          {/* Full Google Keep Footer Bar Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10" ref={menuRef}>
            <div className="flex items-center gap-1 relative">
              {/* Color Palette */}
              <button
                type="button"
                onClick={() => setShowColorPicker(!showColorPicker)}
                className="p-2 text-[#A3A3A3] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                title="Background color"
              >
                <Palette size={16} />
              </button>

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

              {/* Reminders */}
              {onOpenReminder && (
                <button
                  type="button"
                  onClick={() => onOpenReminder(note)}
                  className="p-2 text-[#A3A3A3] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  title="Remind me"
                >
                  <Bell size={16} />
                </button>
              )}

              {/* Archive */}
              <button
                type="button"
                onClick={() => {
                  onArchive(note.id);
                  onClose();
                }}
                className="p-2 text-[#A3A3A3] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                title="Archive"
              >
                <Archive size={16} />
              </button>

              {/* Google Keep style ⋮ More Options Popup Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className="p-2 text-[#A3A3A3] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  title="More options"
                >
                  <MoreVertical size={16} />
                </button>

                {showMoreMenu && (
                  <div className="absolute left-0 bottom-10 z-40 w-52 bg-[#171717] border border-[#262626] rounded-xl shadow-2xl py-1 text-xs text-[#EDEDED] flex flex-col">
                    {/* Delete note */}
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onTrash(note.id);
                        onClose();
                      }}
                      className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between text-red-400 font-medium"
                    >
                      <span>Delete note</span>
                      <Trash2 size={14} />
                    </button>

                    {/* Add label */}
                    {availableLabels.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setShowLabelPicker(true);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Add label</span>
                        <Tag size={14} />
                      </button>
                    )}

                    {/* Add drawing */}
                    {onOpenDrawing && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onOpenDrawing(note);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Add drawing</span>
                        <Paintbrush size={14} />
                      </button>
                    )}

                    {/* Make a copy */}
                    {onDuplicate && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onDuplicate(note);
                          onClose();
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Make a copy</span>
                        <Copy size={14} />
                      </button>
                    )}

                    {/* Show/Hide checkboxes */}
                    <button
                      type="button"
                      onClick={handleToggleChecklistType}
                      className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                    >
                      <span>{type === 'checklist' ? 'Hide checkboxes' : 'Show checkboxes'}</span>
                      <CheckSquare size={14} />
                    </button>

                    {/* Grab image text (OCR) */}
                    {onGrabImageText && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onGrabImageText(note);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Grab image text</span>
                        <Sparkles size={14} />
                      </button>
                    )}

                    {/* Copy to Google Docs / Export */}
                    {onExportDoc && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onExportDoc(note);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Copy to Google Docs</span>
                        <FileText size={14} />
                      </button>
                    )}

                    {/* Version history */}
                    {onOpenVersionHistory && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          onOpenVersionHistory(note);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Version history</span>
                        <History size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="px-5 py-2 bg-white text-black font-bold text-xs rounded-xl hover:bg-neutral-200 transition-colors shadow-md"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default NoteEditModal;
