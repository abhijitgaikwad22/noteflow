import { useState, useEffect, useMemo } from 'react';
import { 
  Search, Trash2, Pin, LogOut, LogIn, ShieldAlert, X, 
  Archive, Tag, LayoutGrid, List, Bell, StickyNote, Edit3, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where } from 'firebase/firestore';

import AuthModal from './components/AuthModal';
import Logo from './components/Logo';
import QuickTakeNoteBar from './components/QuickTakeNoteBar';
import NoteCard from './components/NoteCard';
import NoteEditModal from './components/NoteEditModal';
import EditLabelsModal from './components/EditLabelsModal';
import DrawingModal from './components/DrawingModal';
import ReminderModal from './components/ReminderModal';
import VersionHistoryModal from './components/VersionHistoryModal';

export interface ChecklistItem {
  id: string;
  text: string;
  isCompleted: boolean;
}

export interface NoteVersion {
  timestamp: number;
  title: string;
  content: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  isArchived?: boolean;
  isTrashed?: boolean;
  color?: string;
  labels?: string[];
  reminder?: number | null;
  checklist?: ChecklistItem[];
  drawing?: string;
  imageUrl?: string;
  type?: 'text' | 'checklist';
  versions?: NoteVersion[];
  createdAt: number;
  updatedAt: number;
  userId: string;
  folder?: string;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  // Guest notes stored in transient memory during unsaved guest session
  const [guestNotes, setGuestNotes] = useState<Note[]>([]);
  const [firestoreNotes, setFirestoreNotes] = useState<Note[]>([]);

  // Navigation & View State
  const [navSection, setNavSection] = useState<'notes' | 'reminders' | 'archive' | 'trash' | string>('notes');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Active editing card modal
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  // Modals state
  const [drawingTargetNote, setDrawingTargetNote] = useState<Note | null>(null);
  const [reminderTargetNote, setReminderTargetNote] = useState<Note | null>(null);
  const [versionTargetNote, setVersionTargetNote] = useState<Note | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Custom labels state
  const [customLabels, setCustomLabels] = useState<string[]>(['Work', 'Personal', 'Ideas']);
  const [isLabelsModalOpen, setIsLabelsModalOpen] = useState(false);

  // Guest Warning Modal state
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingExitTarget, setPendingExitTarget] = useState<string | null>(null);

  // Auth Modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Active notes pool depends on auth status
  const notes = useMemo(() => {
    return user ? firestoreNotes : guestNotes;
  }, [user, firestoreNotes, guestNotes]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Protect against browser tab exit when guest has unsaved notes
  useEffect(() => {
    if (!user && guestNotes.some(n => n.title.trim() !== '' || n.content.trim() !== '' || (n.checklist && n.checklist.length > 0))) {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        const message = 'To save your notes safely across all your devices, please log in with your email. Unsaved notes will be lost.';
        e.preventDefault();
        e.returnValue = message;
        return message;
      };
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }
  }, [user, guestNotes]);

  // Auth observer + Guest notes sync to Firestore upon login
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
      
      if (currentUser) {
        if (guestNotes.length > 0) {
          try {
            for (const n of guestNotes) {
              const { id, ...dataToSave } = n;
              await setDoc(doc(db, 'notes', id), {
                ...dataToSave,
                userId: currentUser.uid,
                updatedAt: Date.now()
              });
            }
            setGuestNotes([]);
          } catch (err) {
            console.error('Failed to sync guest notes to Firestore:', err);
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Listen to Firestore notes when user is authenticated
  useEffect(() => {
    if (!user) {
      setFirestoreNotes([]);
      return;
    }

    const q = query(collection(db, 'notes'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedNotes: Note[] = [];
      snapshot.forEach((docSnap) => {
        fetchedNotes.push({ id: docSnap.id, ...docSnap.data() } as Note);
      });
      setFirestoreNotes(fetchedNotes);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notes');
    });

    return () => unsubscribe();
  }, [user]);

  // Filter notes according to active section & search query
  const { pinnedNotes, unpinnedNotes, archivedNotes, trashedNotes } = useMemo(() => {
    let base = notes;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      base = base.filter(n => 
        n.title.toLowerCase().includes(q) || 
        n.content.toLowerCase().includes(q) ||
        n.labels?.some(l => l.toLowerCase().includes(q))
      );
    }

    const trashed = base.filter(n => n.isTrashed);
    const archived = base.filter(n => !n.isTrashed && n.isArchived);

    let activeSectionNotes = base.filter(n => !n.isTrashed && !n.isArchived);
    if (navSection === 'reminders') {
      activeSectionNotes = activeSectionNotes.filter(n => n.reminder);
    } else if (navSection !== 'notes' && navSection !== 'archive' && navSection !== 'trash') {
      activeSectionNotes = activeSectionNotes.filter(n => n.labels?.includes(navSection));
    }

    const pinned = activeSectionNotes.filter(n => n.isPinned).sort((a, b) => b.updatedAt - a.updatedAt);
    const unpinned = activeSectionNotes.filter(n => !n.isPinned).sort((a, b) => b.updatedAt - a.updatedAt);

    return {
      pinnedNotes: pinned,
      unpinnedNotes: unpinned,
      archivedNotes: archived,
      trashedNotes: trashed,
    };
  }, [notes, navSection, searchQuery]);

  const openAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const confirmExitWithoutSaving = () => {
    setShowLoginModal(false);
    if (!user && editingNote) {
      setGuestNotes(prev => prev.filter(n => n.id !== editingNote.id));
    }
    setEditingNote(null);
    setPendingExitTarget(null);
  };

  // Create new note from QuickBar
  const handleCreateNoteFromBar = async (noteData: {
    title: string;
    content: string;
    isPinned: boolean;
    color: string;
    labels: string[];
    type: 'text' | 'checklist';
    checklist: ChecklistItem[];
  }) => {
    const newId = crypto.randomUUID();
    const newNote: Note = {
      id: newId,
      title: noteData.title,
      content: noteData.content,
      isPinned: noteData.isPinned,
      color: noteData.color,
      labels: noteData.labels,
      type: noteData.type,
      checklist: noteData.checklist,
      versions: [{ timestamp: Date.now(), title: noteData.title, content: noteData.content }],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      userId: user ? user.uid : 'guest',
    };

    if (user) {
      setFirestoreNotes(prev => [newNote, ...prev]);
      try {
        const { id, ...dataToSave } = newNote;
        await setDoc(doc(db, 'notes', newId), dataToSave);
      } catch (error) {
        console.error('Firestore note creation error:', error);
      }
    } else {
      setGuestNotes(prev => [newNote, ...prev]);
    }
  };

  // Update Note & Record Version History
  const handleUpdateNote = async (id: string, updates: Partial<Note>) => {
    const updatedAt = Date.now();
    const currentNote = notes.find(n => n.id === id);

    let updatedVersions = currentNote?.versions || [];
    if (currentNote && (updates.title !== undefined || updates.content !== undefined)) {
      const newVer: NoteVersion = {
        timestamp: updatedAt,
        title: updates.title ?? currentNote.title,
        content: updates.content ?? currentNote.content,
      };
      updatedVersions = [newVer, ...updatedVersions].slice(0, 15);
    }

    const finalUpdates = { ...updates, versions: updatedVersions, updatedAt };

    if (user) {
      setFirestoreNotes(prev => prev.map(n => n.id === id ? { ...n, ...finalUpdates } : n));
      try {
        const payload: any = { ...finalUpdates };
        Object.keys(payload).forEach(key => {
          if (payload[key] === undefined) delete payload[key];
        });
        await updateDoc(doc(db, 'notes', id), payload);
      } catch (error) {
        console.error('Firestore note update error:', error);
      }
    } else {
      setGuestNotes(prev => prev.map(n => n.id === id ? { ...n, ...finalUpdates } : n));
    }
  };

  // Duplicate Note
  const handleDuplicateNote = async (noteToCopy: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newId = crypto.randomUUID();
    const duplicatedNote: Note = {
      ...noteToCopy,
      id: newId,
      title: noteToCopy.title ? `${noteToCopy.title} (Copy)` : 'Copy of Note',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    if (user) {
      setFirestoreNotes(prev => [duplicatedNote, ...prev]);
      try {
        const { id, ...dataToSave } = duplicatedNote;
        await setDoc(doc(db, 'notes', newId), dataToSave);
      } catch (error) {
        console.error('Firestore duplicate error:', error);
      }
    } else {
      setGuestNotes(prev => [duplicatedNote, ...prev]);
    }
    showToast('Note duplicated');
  };

  // Toggle Checkboxes
  const handleToggleCheckboxes = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = notes.find(n => n.id === id);
    if (!target) return;

    if (target.type === 'checklist') {
      const text = target.checklist?.map(i => i.text).join('\n') || '';
      handleUpdateNote(id, { type: 'text', content: text });
    } else {
      const lines = target.content.replace(/<[^>]*>?/gm, '\n').split('\n').filter(l => l.trim().length > 0);
      const items: ChecklistItem[] = lines.map(l => ({ id: crypto.randomUUID(), text: l.trim(), isCompleted: false }));
      handleUpdateNote(id, { type: 'checklist', checklist: items });
    }
  };

  // Grab image text (OCR / Extractor Simulator)
  const handleGrabImageText = (note: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const extracted = `Extracted Text from Image:\n- Key Insights & Project Notes\n- Document Reference ID: ${note.id.slice(0, 8)}`;
    const newContent = note.content ? `${note.content}\n\n${extracted}` : extracted;
    handleUpdateNote(note.id, { content: newContent });
    showToast('Text extracted from image into note!');
  };

  // Export to Google Docs / Document File Download
  const handleExportDoc = (note: Note, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const titleText = note.title || 'Untitled Note';
    const bodyText = note.content.replace(/<[^>]*>?/gm, '');
    const docContent = `# ${titleText}\n\n${bodyText}\n\n--- \nExported from NoteFlow on ${new Date().toLocaleDateString()}`;

    // Trigger document download
    const blob = new Blob([docContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${titleText.toLowerCase().replace(/[^a-z0-9]/gi, '_')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Document exported & downloaded!');
  };

  // Save Drawing to Note
  const handleSaveDrawingToNote = (dataUrl: string) => {
    if (drawingTargetNote) {
      handleUpdateNote(drawingTargetNote.id, { drawing: dataUrl });
      showToast('Drawing added to note');
    }
  };

  // Set Reminder on Note
  const handleSetReminderOnNote = (timestamp: number | null) => {
    if (reminderTargetNote) {
      handleUpdateNote(reminderTargetNote.id, { reminder: timestamp });
      showToast(timestamp ? 'Reminder scheduled' : 'Reminder removed');
    }
  };

  // Restore Past Version
  const handleRestoreVersion = (ver: NoteVersion) => {
    if (versionTargetNote) {
      handleUpdateNote(versionTargetNote.id, { title: ver.title, content: ver.content });
      showToast('Restored previous version');
    }
  };

  // Toggle Pin
  const handleTogglePin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const note = notes.find(n => n.id === id);
    if (note) handleUpdateNote(id, { isPinned: !note.isPinned });
  };

  // Color Change
  const handleColorChange = (id: string, color: string, e: React.MouseEvent) => {
    e.stopPropagation();
    handleUpdateNote(id, { color });
  };

  // Archive Note
  const handleArchiveNote = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const note = notes.find(n => n.id === id);
    if (note) {
      handleUpdateNote(id, { isArchived: !note.isArchived, isPinned: false });
      showToast(note.isArchived ? 'Note unarchived' : 'Note archived');
    }
  };

  // Trash Note
  const handleTrashNote = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    handleUpdateNote(id, { isTrashed: true, isPinned: false });
    showToast('Note moved to Trash');
  };

  // Restore Note
  const handleRestoreNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    handleUpdateNote(id, { isTrashed: false });
    showToast('Note restored');
  };

  // Delete Permanently
  const handleDeleteForever = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (user) {
      setFirestoreNotes(prev => prev.filter(n => n.id !== id));
      try {
        await deleteDoc(doc(db, 'notes', id));
      } catch (error) {
        console.error('Firestore delete error:', error);
      }
    } else {
      setGuestNotes(prev => prev.filter(n => n.id !== id));
    }
    showToast('Note deleted permanently');
  };

  // Toggle Label on card
  const handleToggleCardLabel = (id: string, label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const note = notes.find(n => n.id === id);
    if (note) {
      const current = note.labels || [];
      const updated = current.includes(label) ? current.filter(l => l !== label) : [...current, label];
      handleUpdateNote(id, { labels: updated });
    }
  };

  // Create Custom Label
  const handleCreateLabel = (name: string) => {
    if (!customLabels.includes(name)) {
      setCustomLabels(prev => [...prev, name]);
    }
  };

  // Delete Custom Label
  const handleDeleteLabel = (name: string) => {
    setCustomLabels(prev => prev.filter(l => l !== name));
    if (navSection === name) setNavSection('notes');
  };

  if (loadingAuth) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-[#050505] text-[#EDEDED] gap-4">
        <Logo size="xl" variant="full" />
        <p className="text-xs text-[#737373] tracking-widest uppercase animate-pulse">Loading NoteFlow...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#050505] text-[#FAFAFA] font-sans overflow-hidden relative selection:bg-white/20">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 px-4 py-2.5 bg-[#1F1F1F] border border-[#333] text-white text-xs font-semibold rounded-xl shadow-2xl flex items-center gap-2"
          >
            <Check size={14} className="text-green-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        initialMode={authModalMode} 
      />

      {/* Drawing Canvas Modal */}
      <DrawingModal
        isOpen={!!drawingTargetNote}
        onClose={() => setDrawingTargetNote(null)}
        onSaveDrawing={handleSaveDrawingToNote}
      />

      {/* Reminder Scheduler Modal */}
      <ReminderModal
        isOpen={!!reminderTargetNote}
        onClose={() => setReminderTargetNote(null)}
        onSetReminder={handleSetReminderOnNote}
        currentReminder={reminderTargetNote?.reminder}
      />

      {/* Version History Modal */}
      <VersionHistoryModal
        isOpen={!!versionTargetNote}
        onClose={() => setVersionTargetNote(null)}
        versions={versionTargetNote?.versions}
        onRestoreVersion={handleRestoreVersion}
      />

      {/* Edit Labels Modal */}
      <EditLabelsModal
        isOpen={isLabelsModalOpen}
        onClose={() => setIsLabelsModalOpen(false)}
        labels={customLabels}
        onCreateLabel={handleCreateLabel}
        onDeleteLabel={handleDeleteLabel}
      />

      {/* Card Editor Modal */}
      <NoteEditModal
        note={editingNote}
        isOpen={!!editingNote}
        onClose={() => setEditingNote(null)}
        onUpdate={handleUpdateNote}
        onTrash={handleTrashNote}
        onArchive={handleArchiveNote}
        onDuplicate={handleDuplicateNote}
        onOpenDrawing={setDrawingTargetNote}
        onOpenReminder={setReminderTargetNote}
        onOpenVersionHistory={setVersionTargetNote}
        onGrabImageText={(n) => handleGrabImageText(n)}
        onExportDoc={(n) => handleExportDoc(n)}
        availableLabels={customLabels}
      />

      {/* Guest Login Warning Notification Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-2xl p-6 shadow-2xl relative text-left"
            >
              <button
                onClick={() => setShowLoginModal(false)}
                className="absolute right-4 top-4 text-[#737373] hover:text-[#FAFAFA] transition-colors p-1"
                aria-label="Close notification"
              >
                <X size={18} />
              </button>

              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center mb-4 text-amber-400 shadow-sm shadow-amber-500/10">
                <ShieldAlert size={24} />
              </div>

              <h3 className="text-lg font-semibold text-[#FAFAFA] mb-2">
                Save Your Notes Safely
              </h3>

              <p className="text-sm text-[#A3A3A3] leading-relaxed mb-4">
                To save your notes safely across all your devices, please log in with your email.
              </p>

              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300 text-xs leading-relaxed mb-6 font-medium">
                ⚠️ Note: If you exit without logging in, your notes will not be saved to our servers or storage and will be permanently lost when you leave this session.
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    setShowLoginModal(false);
                    openAuthModal('signin');
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-white text-black font-semibold text-sm rounded-xl hover:bg-neutral-200 transition-all shadow-md shadow-white/5"
                >
                  <LogIn size={16} />
                  Log In / Sign Up to Save
                </button>
                <button
                  onClick={confirmExitWithoutSaving}
                  className="py-2.5 px-4 bg-[#1F1F1F] text-[#A3A3A3] hover:text-[#FAFAFA] hover:bg-[#262626] font-medium text-sm rounded-xl transition-all border border-[#262626]"
                >
                  Exit Without Saving
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Google Keep Style Top Header */}
      <header className="h-16 px-4 border-b border-[#1F1F1F] bg-[#0A0A0A] flex items-center justify-between gap-4 flex-shrink-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-[#737373] hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            title="Toggle sidebar"
          >
            <StickyNote size={20} />
          </button>
          <Logo size="sm" variant="full" />
        </div>

        {/* Center Search Bar */}
        <div className="flex-1 max-w-xl relative hidden md:block">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737373]" size={16} />
          <input
            type="text"
            placeholder="Search notes, labels..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#141414] text-sm text-[#FAFAFA] placeholder-[#737373] border border-[#262626] rounded-xl outline-none focus:bg-[#1A1A1A] focus:border-neutral-500 transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-white">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Header Right Utilities */}
        <div className="flex items-center gap-2">
          {/* Grid vs List View Toggle */}
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            className="p-2 text-[#A3A3A3] hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            title={viewMode === 'grid' ? 'List view' : 'Grid view'}
          >
            {viewMode === 'grid' ? <List size={18} /> : <LayoutGrid size={18} />}
          </button>

          {/* User Auth status button */}
          {user ? (
            <button
              onClick={() => signOut(auth)}
              className="flex items-center gap-2 p-1.5 px-3 bg-[#141414] hover:bg-[#1F1F1F] border border-[#262626] rounded-xl text-xs text-[#EDEDED] font-medium transition-colors"
              title={`Signed in as ${user.email}`}
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">{user.email?.split('@')[0]}</span>
            </button>
          ) : (
            <button
              onClick={() => openAuthModal('signin')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-black font-semibold text-xs rounded-xl hover:bg-neutral-200 transition-colors shadow-sm"
            >
              <LogIn size={14} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Navigation Sidebar Drawer */}
        <aside
          className={`bg-[#0A0A0A] border-r border-[#1F1F1F] flex flex-col flex-shrink-0 transition-all duration-300 z-20 ${isSidebarOpen ? 'w-60' : 'w-16'}`}
        >
          <div className="p-3 flex flex-col gap-1 overflow-y-auto scrollbar-hide flex-1">
            {/* Notes Section */}
            <button
              onClick={() => setNavSection('notes')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${navSection === 'notes' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#A3A3A3] hover:bg-white/5 hover:text-white'}`}
            >
              <StickyNote size={18} />
              {isSidebarOpen && <span>Notes</span>}
            </button>

            {/* Reminders Section */}
            <button
              onClick={() => setNavSection('reminders')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${navSection === 'reminders' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#A3A3A3] hover:bg-white/5 hover:text-white'}`}
            >
              <Bell size={18} />
              {isSidebarOpen && <span>Reminders</span>}
            </button>

            {/* Custom Labels Section */}
            {customLabels.map(lbl => (
              <button
                key={lbl}
                onClick={() => setNavSection(lbl)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${navSection === lbl ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#A3A3A3] hover:bg-white/5 hover:text-white'}`}
              >
                <Tag size={18} />
                {isSidebarOpen && <span className="truncate">{lbl}</span>}
              </button>
            ))}

            {/* Edit Labels Action */}
            <button
              onClick={() => setIsLabelsModalOpen(true)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#737373] hover:bg-white/5 hover:text-white transition-colors"
            >
              <Edit3 size={18} />
              {isSidebarOpen && <span>Edit labels</span>}
            </button>

            <div className="w-full h-[1px] bg-[#1F1F1F] my-2" />

            {/* Archive Section */}
            <button
              onClick={() => setNavSection('archive')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${navSection === 'archive' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#A3A3A3] hover:bg-white/5 hover:text-white'}`}
            >
              <Archive size={18} />
              {isSidebarOpen && <span>Archive</span>}
            </button>

            {/* Trash Section */}
            <button
              onClick={() => setNavSection('trash')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${navSection === 'trash' ? 'bg-white text-black font-semibold shadow-sm' : 'text-[#A3A3A3] hover:bg-white/5 hover:text-white'}`}
            >
              <Trash2 size={18} />
              {isSidebarOpen && <span>Trash</span>}
            </button>
          </div>
        </aside>

        {/* Content View Workspace */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 scrollbar-hide">
          {/* Quick Floating "Take a note..." Bar (Visible in Notes view) */}
          {navSection !== 'archive' && navSection !== 'trash' && (
            <QuickTakeNoteBar
              onSaveNote={handleCreateNoteFromBar}
              availableLabels={customLabels}
            />
          )}

          {/* Active View Content */}
          {navSection === 'archive' ? (
            /* Archive View */
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#737373] mb-4">Archive</h2>
              {archivedNotes.length === 0 ? (
                <div className="py-20 text-center text-[#737373]">
                  <Archive size={48} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">Your archived notes appear here</p>
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'flex flex-col gap-3'}>
                  {archivedNotes.map(note => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      onEdit={setEditingNote}
                      onPin={handleTogglePin}
                      onColorChange={handleColorChange}
                      onArchive={handleArchiveNote}
                      onTrash={handleTrashNote}
                      onDuplicate={handleDuplicateNote}
                      onToggleCheckboxes={handleToggleCheckboxes}
                      onOpenDrawing={(n) => setDrawingTargetNote(n)}
                      onOpenReminder={(n) => setReminderTargetNote(n)}
                      onOpenVersionHistory={(n) => setVersionTargetNote(n)}
                      onGrabImageText={(n) => handleGrabImageText(n)}
                      onExportDoc={(n) => handleExportDoc(n)}
                      availableLabels={customLabels}
                      onToggleLabel={handleToggleCardLabel}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : navSection === 'trash' ? (
            /* Trash View */
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#737373] mb-4">Trash</h2>
              {trashedNotes.length === 0 ? (
                <div className="py-20 text-center text-[#737373]">
                  <Trash2 size={48} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">No notes in Trash</p>
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'flex flex-col gap-3'}>
                  {trashedNotes.map(note => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      onEdit={setEditingNote}
                      onPin={handleTogglePin}
                      onColorChange={handleColorChange}
                      onArchive={handleArchiveNote}
                      onTrash={handleTrashNote}
                      onRestore={handleRestoreNote}
                      onDeleteForever={handleDeleteForever}
                      availableLabels={customLabels}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Standard Notes View (Pinned & Others Masonry Layout) */
            <div className="flex flex-col gap-8">
              {/* Pinned Section */}
              {pinnedNotes.length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#737373] mb-3 px-1">Pinned</h2>
                  <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'flex flex-col gap-3'}>
                    {pinnedNotes.map(note => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        onEdit={setEditingNote}
                        onPin={handleTogglePin}
                        onColorChange={handleColorChange}
                        onArchive={handleArchiveNote}
                        onTrash={handleTrashNote}
                        onDuplicate={handleDuplicateNote}
                        onToggleCheckboxes={handleToggleCheckboxes}
                        onOpenDrawing={(n) => setDrawingTargetNote(n)}
                        onOpenReminder={(n) => setReminderTargetNote(n)}
                        onOpenVersionHistory={(n) => setVersionTargetNote(n)}
                        onGrabImageText={(n) => handleGrabImageText(n)}
                        onExportDoc={(n) => handleExportDoc(n)}
                        availableLabels={customLabels}
                        onToggleLabel={handleToggleCardLabel}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Others Section */}
              <div>
                {pinnedNotes.length > 0 && unpinnedNotes.length > 0 && (
                  <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#737373] mb-3 px-1">Others</h2>
                )}
                {unpinnedNotes.length === 0 && pinnedNotes.length === 0 ? (
                  <div className="py-20 text-center text-[#737373]">
                    <StickyNote size={48} className="mx-auto mb-3 opacity-30" />
                    <p className="text-sm font-medium">Notes you add appear here</p>
                  </div>
                ) : (
                  <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'flex flex-col gap-3'}>
                    {unpinnedNotes.map(note => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        onEdit={setEditingNote}
                        onPin={handleTogglePin}
                        onColorChange={handleColorChange}
                        onArchive={handleArchiveNote}
                        onTrash={handleTrashNote}
                        onDuplicate={handleDuplicateNote}
                        onToggleCheckboxes={handleToggleCheckboxes}
                        onOpenDrawing={(n) => setDrawingTargetNote(n)}
                        onOpenReminder={(n) => setReminderTargetNote(n)}
                        onOpenVersionHistory={(n) => setVersionTargetNote(n)}
                        onGrabImageText={(n) => handleGrabImageText(n)}
                        onExportDoc={(n) => handleExportDoc(n)}
                        availableLabels={customLabels}
                        onToggleLabel={handleToggleCardLabel}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
