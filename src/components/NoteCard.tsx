import React, { useState, useRef, useEffect } from 'react';
import { 
  Pin, Palette, Archive, Trash2, Tag, CheckSquare, RotateCcw, MoreVertical, 
  Copy, Bell, Check, Paintbrush, FileText, History, Image as ImageIcon, Sparkles 
} from 'lucide-react';
import { Note } from '../App';
import { CARD_COLORS } from './QuickTakeNoteBar';

export interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onPin: (id: string, e: React.MouseEvent) => void;
  onColorChange: (id: string, color: string, e: React.MouseEvent) => void;
  onArchive: (id: string, e: React.MouseEvent) => void;
  onTrash: (id: string, e: React.MouseEvent) => void;
  onDuplicate?: (note: Note, e: React.MouseEvent) => void;
  onToggleCheckboxes?: (id: string, e: React.MouseEvent) => void;
  onOpenDrawing?: (note: Note, e: React.MouseEvent) => void;
  onOpenReminder?: (note: Note, e: React.MouseEvent) => void;
  onOpenVersionHistory?: (note: Note, e: React.MouseEvent) => void;
  onGrabImageText?: (note: Note, e: React.MouseEvent) => void;
  onExportDoc?: (note: Note, e: React.MouseEvent) => void;
  onRestore?: (id: string, e: React.MouseEvent) => void;
  onDeleteForever?: (id: string, e: React.MouseEvent) => void;
  availableLabels: string[];
  onToggleLabel?: (id: string, label: string, e: React.MouseEvent) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onEdit,
  onPin,
  onColorChange,
  onArchive,
  onTrash,
  onDuplicate,
  onToggleCheckboxes,
  onOpenDrawing,
  onOpenReminder,
  onOpenVersionHistory,
  onGrabImageText,
  onExportDoc,
  onRestore,
  onDeleteForever,
  availableLabels,
  onToggleLabel,
}) => {
  const [showPalette, setShowPalette] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const colorObj = CARD_COLORS.find(c => c.id === note.color) || CARD_COLORS[0];
  const isTrashed = note.isTrashed;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
        setShowLabels(false);
        setShowPalette(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleCopyText = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = `${note.title}\n\n${note.content.replace(/<[^>]*>?/gm, '')}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setShowMoreMenu(false);
  };

  const formatDateShort = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const formatReminderBadge = (timestamp: number) => {
    const d = new Date(timestamp);
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div
      onClick={() => !isTrashed && onEdit(note)}
      className={`group relative flex flex-col justify-between p-4 rounded-2xl ${colorObj.bg} border ${colorObj.border} hover:border-neutral-500/50 shadow-md hover:shadow-xl transition-all duration-200 cursor-pointer overflow-hidden min-h-[140px]`}
    >
      <div>
        {/* Optional Drawing Thumbnail */}
        {note.drawing && (
          <div className="w-full h-32 mb-3 rounded-xl overflow-hidden bg-black/40 border border-white/10 flex items-center justify-center">
            <img src={note.drawing} alt="Note drawing" className="w-full h-full object-contain" />
          </div>
        )}

        {/* Optional Image Thumbnail */}
        {note.imageUrl && (
          <div className="w-full h-36 mb-3 rounded-xl overflow-hidden bg-black/40 border border-white/10">
            <img src={note.imageUrl} alt="Attachment" className="w-full h-full object-cover" />
          </div>
        )}

        {/* Top Header: Title & Pin */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-sm text-[#FAFAFA] tracking-tight leading-snug break-words">
            {note.title || 'Untitled'}
          </h3>
          {!isTrashed && (
            <button
              onClick={(e) => onPin(note.id, e)}
              className={`p-1.5 rounded-full transition-opacity opacity-0 group-hover:opacity-100 ${note.isPinned ? 'opacity-100 text-white' : 'text-[#737373] hover:text-white'}`}
              title={note.isPinned ? 'Unpin' : 'Pin'}
            >
              <Pin size={14} className={note.isPinned ? 'fill-current text-white' : ''} />
            </button>
          )}
        </div>

        {/* Content Snippet or Checklist */}
        {note.type === 'checklist' && note.checklist && note.checklist.length > 0 ? (
          <div className="flex flex-col gap-1 my-2">
            {note.checklist.slice(0, 5).map(item => (
              <div key={item.id} className="flex items-center gap-2 text-xs text-[#EDEDED]">
                <div className={`w-3.5 h-3.5 rounded border ${item.isCompleted ? 'bg-indigo-500 border-indigo-500 flex items-center justify-center' : 'border-neutral-500'}`}>
                  {item.isCompleted && <span className="text-[10px] text-white">✓</span>}
                </div>
                <span className={`truncate ${item.isCompleted ? 'line-through opacity-50' : ''}`}>{item.text}</span>
              </div>
            ))}
            {note.checklist.length > 5 && (
              <span className="text-[11px] text-[#737373] mt-1">+ {note.checklist.length - 5} more items</span>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#A3A3A3] line-clamp-6 leading-relaxed whitespace-pre-wrap break-words mb-3">
            {note.content ? note.content.replace(/<[^>]*>?/gm, '') : 'Empty note'}
          </p>
        )}

        {/* Reminder Badge */}
        {note.reminder && (
          <div className="inline-flex items-center gap-1 px-2 py-0.5 mb-2 bg-white/10 rounded-md text-[10px] text-amber-300 font-medium border border-amber-500/20">
            <Bell size={10} />
            <span>{formatReminderBadge(note.reminder)}</span>
          </div>
        )}

        {/* Label Tags Pills */}
        {note.labels && note.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {note.labels.map(lbl => (
              <span key={lbl} className="px-2 py-0.5 bg-white/10 rounded-md text-[10px] text-[#EDEDED] font-medium">
                {lbl}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Quick Action Toolbar on Hover */}
      <div className="mt-3 pt-2 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity border-t border-white/5 relative z-10" onClick={e => e.stopPropagation()}>
        {!isTrashed ? (
          <div className="flex items-center gap-1 w-full justify-between" ref={menuRef}>
            <div className="flex items-center gap-0.5">
              {/* Color Palette Button */}
              <div className="relative">
                <button
                  onClick={() => setShowPalette(!showPalette)}
                  className="p-1.5 text-[#737373] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  title="Change background color"
                >
                  <Palette size={14} />
                </button>

                {showPalette && (
                  <div className="absolute left-0 bottom-8 z-30 p-2 bg-[#171717] border border-[#262626] rounded-xl shadow-2xl flex items-center gap-1.5">
                    {CARD_COLORS.map(c => (
                      <button
                        key={c.id}
                        onClick={(e) => {
                          onColorChange(note.id, c.id, e);
                          setShowPalette(false);
                        }}
                        className="w-5 h-5 rounded-full border border-white/20 hover:scale-125 transition-transform"
                        style={{ backgroundColor: c.dot }}
                        title={c.label}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Reminders Button */}
              {onOpenReminder && (
                <button
                  onClick={(e) => onOpenReminder(note, e)}
                  className="p-1.5 text-[#737373] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  title="Remind me"
                >
                  <Bell size={14} />
                </button>
              )}

              {/* Label Picker Button */}
              {availableLabels.length > 0 && onToggleLabel && (
                <div className="relative">
                  <button
                    onClick={() => setShowLabels(!showLabels)}
                    className="p-1.5 text-[#737373] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                    title="Add label"
                  >
                    <Tag size={14} />
                  </button>

                  {showLabels && (
                    <div className="absolute left-0 bottom-8 z-30 p-2 bg-[#171717] border border-[#262626] rounded-xl shadow-2xl flex flex-col gap-1 min-w-[130px]">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373] px-2 py-1">Labels</span>
                      {availableLabels.map(lbl => (
                        <label key={lbl} className="flex items-center gap-2 px-2 py-1 text-xs text-[#FAFAFA] hover:bg-white/10 rounded cursor-pointer">
                          <input
                            type="checkbox"
                            checked={note.labels?.includes(lbl)}
                            onChange={(e) => onToggleLabel(note.id, lbl, e as any)}
                            className="rounded border-neutral-600"
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Archive Button */}
              <button
                onClick={(e) => onArchive(note.id, e)}
                className="p-1.5 text-[#737373] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                title={note.isArchived ? 'Unarchive' : 'Archive'}
              >
                <Archive size={14} />
              </button>

              {/* Google Keep style ⋮ More Options Popup Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className="p-1.5 text-[#737373] hover:text-white rounded-full hover:bg-white/10 transition-colors"
                  title="More options"
                >
                  <MoreVertical size={14} />
                </button>

                {showMoreMenu && (
                  <div className="absolute right-0 bottom-8 z-40 w-52 bg-[#171717] border border-[#262626] rounded-xl shadow-2xl py-1 text-xs text-[#EDEDED] flex flex-col">
                    {/* Delete Note */}
                    <button
                      onClick={(e) => {
                        setShowMoreMenu(false);
                        onTrash(note.id, e);
                      }}
                      className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between text-red-400 font-medium"
                    >
                      <span>Delete note</span>
                      <Trash2 size={12} />
                    </button>

                    {/* Add Label */}
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        setShowLabels(true);
                      }}
                      className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                    >
                      <span>Add label</span>
                      <Tag size={12} />
                    </button>

                    {/* Add Drawing */}
                    {onOpenDrawing && (
                      <button
                        onClick={(e) => {
                          setShowMoreMenu(false);
                          onOpenDrawing(note, e);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Add drawing</span>
                        <Paintbrush size={12} />
                      </button>
                    )}

                    {/* Make a Copy */}
                    {onDuplicate && (
                      <button
                        onClick={(e) => {
                          setShowMoreMenu(false);
                          onDuplicate(note, e);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Make a copy</span>
                        <Copy size={12} />
                      </button>
                    )}

                    {/* Show/Hide Checkboxes */}
                    {onToggleCheckboxes && (
                      <button
                        onClick={(e) => {
                          setShowMoreMenu(false);
                          onToggleCheckboxes(note.id, e);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>{note.type === 'checklist' ? 'Hide checkboxes' : 'Show checkboxes'}</span>
                        <CheckSquare size={12} />
                      </button>
                    )}

                    {/* Grab Image Text (OCR / Transcribe) */}
                    {onGrabImageText && (
                      <button
                        onClick={(e) => {
                          setShowMoreMenu(false);
                          onGrabImageText(note, e);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Grab image text</span>
                        <Sparkles size={12} />
                      </button>
                    )}

                    {/* Copy to Google Docs / Export Document */}
                    {onExportDoc && (
                      <button
                        onClick={(e) => {
                          setShowMoreMenu(false);
                          onExportDoc(note, e);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Copy to Google Docs</span>
                        <FileText size={12} />
                      </button>
                    )}

                    {/* Version History */}
                    {onOpenVersionHistory && (
                      <button
                        onClick={(e) => {
                          setShowMoreMenu(false);
                          onOpenVersionHistory(note, e);
                        }}
                        className="px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>Version history</span>
                        <History size={12} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <span className="text-[10px] text-[#737373] font-medium ml-2 flex-shrink-0">
              {formatDateShort(note.updatedAt)}
            </span>
          </div>
        ) : (
          /* Trash View Actions */
          <div className="flex items-center gap-2 w-full justify-end">
            {onRestore && (
              <button
                onClick={(e) => onRestore(note.id, e)}
                className="flex items-center gap-1 px-2.5 py-1 bg-white/10 text-white rounded-lg text-xs hover:bg-white/20 transition-colors"
                title="Restore note"
              >
                <RotateCcw size={12} />
                <span>Restore</span>
              </button>
            )}
            {onDeleteForever && (
              <button
                onClick={(e) => onDeleteForever(note.id, e)}
                className="p-1.5 text-red-400 hover:text-red-300 transition-colors"
                title="Delete forever"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteCard;
