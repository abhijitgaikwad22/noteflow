import { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Plus, Trash2, FileText, Pin, ChevronLeft, LogOut, Folder, LogIn, ShieldAlert, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut, User, getRedirectResult } from 'firebase/auth';
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where } from 'firebase/firestore';
import RichTextEditor from './components/RichTextEditor';
import Onboarding from './components/Onboarding';
import FolderSelect from './components/FolderSelect';
import AuthModal from './components/AuthModal';

export interface Note {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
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
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const LOCAL_STORAGE_KEY = 'noteflow_guest_notes';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  
  const [guestNotes, setGuestNotes] = useState<Note[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error('Failed to load guest notes from localStorage:', e);
      return [];
    }
  });
  const [firestoreNotes, setFirestoreNotes] = useState<Note[]>([]);

  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  
  // Warning notification modal when a guest exits/closes a note
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Auth Modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Active notes pool depends on auth status
  const notes = useMemo(() => {
    return user ? firestoreNotes : guestNotes;
  }, [user, firestoreNotes, guestNotes]);

  // Persist guest notes locally
  useEffect(() => {
    if (!user) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(guestNotes));
    }
  }, [guestNotes, user]);

  // Auth observer + Guest notes sync to Firestore upon login
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      console.error('Redirect sign-in error:', err);
    });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
      
      if (currentUser) {
        const hasSeenOnboarding = localStorage.getItem('noteflow_onboarding_completed');
        if (!hasSeenOnboarding) {
          setShowOnboarding(true);
        }

        // Auto-sync guest notes to Firestore when user signs in
        try {
          const savedGuestNotes = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (savedGuestNotes) {
            const parsedNotes: Note[] = JSON.parse(savedGuestNotes);
            if (parsedNotes.length > 0) {
              for (const n of parsedNotes) {
                const { id, ...dataToSave } = n;
                await setDoc(doc(db, 'notes', id), {
                  ...dataToSave,
                  userId: currentUser.uid,
                  updatedAt: Date.now()
                });
              }
              localStorage.removeItem(LOCAL_STORAGE_KEY);
              setGuestNotes([]);
            }
          }
        } catch (err) {
          console.error('Failed to sync guest notes to Firestore:', err);
        }
      } else {
        setShowOnboarding(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleCompleteOnboarding = () => {
    localStorage.setItem('noteflow_onboarding_completed', 'true');
    setShowOnboarding(false);
  };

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

  const activeNote = useMemo(() => notes.find(n => n.id === activeNoteId), [notes, activeNoteId]);

  const folders = useMemo(() => {
    const f = new Set<string>();
    notes.forEach(n => {
      if (n.folder && n.folder.trim() !== '') {
        f.add(n.folder.trim());
      }
    });
    return Array.from(f).sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    let filtered = notes;
    if (searchQuery.trim()) {
      const queryText = searchQuery.toLowerCase();
      filtered = filtered.filter(
        n => n.title.toLowerCase().includes(queryText) || n.content.replace(/<[^>]*>?/gm, '').toLowerCase().includes(queryText)
      );
    }
    
    if (activeFolder !== null) {
      if (activeFolder === '') {
        filtered = filtered.filter(n => !n.folder || n.folder.trim() === '');
      } else {
        filtered = filtered.filter(n => n.folder?.trim() === activeFolder);
      }
    }
    
    // Sort: Pinned first, then by updated date
    return filtered.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [notes, searchQuery, activeFolder]);

  const openAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleExitNote = (nextNoteId: string | null = null) => {
    if (!user && activeNoteId && activeNoteId !== nextNoteId) {
      setShowLoginModal(true);
    }
    setActiveNoteId(nextNoteId);
  };

  const createNote = async () => {
    const newId = crypto.randomUUID();
    const newNote: Note = {
      id: newId,
      title: '',
      content: '',
      isPinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      userId: user ? user.uid : 'guest',
    };
    if (activeFolder && activeFolder !== '') {
      newNote.folder = activeFolder;
    }
    
    // If guest was previously on another note, trigger warning check
    if (!user && activeNoteId) {
      setShowLoginModal(true);
    }

    setActiveNoteId(newId);
    setSearchQuery('');

    if (user) {
      try {
        const { id, ...dataToSave } = newNote;
        await setDoc(doc(db, 'notes', newId), dataToSave);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `notes/${newId}`);
      }
    } else {
      setGuestNotes(prev => [newNote, ...prev]);
    }

    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 50);
  };

  const updateActiveNote = async (updates: Partial<Pick<Note, 'title' | 'content' | 'isPinned' | 'folder'>>) => {
    if (!activeNoteId) return;
    const updatedAt = Date.now();

    if (user) {
      try {
        const payload: any = { ...updates, updatedAt };
        Object.keys(payload).forEach(key => {
          if (payload[key] === undefined) {
            delete payload[key];
          }
        });
        await updateDoc(doc(db, 'notes', activeNoteId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notes/${activeNoteId}`);
      }
    } else {
      setGuestNotes(prev => prev.map(n => n.id === activeNoteId ? { ...n, ...updates, updatedAt } : n));
    }
  };

  const deleteNote = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (activeNoteId === id) {
      setActiveNoteId(null);
    }

    if (user) {
      try {
        await deleteDoc(doc(db, 'notes', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `notes/${id}`);
      }
    } else {
      setGuestNotes(prev => prev.filter(n => n.id !== id));
    }
  };
  
  const togglePin = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const noteToPin = notes.find(n => n.id === id);
    if (!noteToPin) return;
    
    const newPinned = !noteToPin.isPinned;
    const updatedAt = Date.now();

    if (user) {
      try {
        await updateDoc(doc(db, 'notes', id), {
          isPinned: newPinned,
          updatedAt
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notes/${id}`);
      }
    } else {
      setGuestNotes(prev => prev.map(n => n.id === id ? { ...n, isPinned: newPinned, updatedAt } : n));
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (loadingAuth) {
    return <div className="flex h-screen items-center justify-center bg-[#050505] text-[#EDEDED] text-sm tracking-wide">Loading NoteFlow...</div>;
  }

  return (
    <div className="flex h-screen bg-[#050505] text-[#FAFAFA] font-sans overflow-hidden relative selection:bg-white/20 safe-pt safe-pb safe-pl safe-pr">
      <AnimatePresence>
        {showOnboarding && <Onboarding onComplete={handleCompleteOnboarding} />}
      </AnimatePresence>

      {/* Auth Modal (Sign In / Sign Up) */}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        initialMode={authModalMode} 
      />
      
      {/* Login Warning Notification Modal for Guests */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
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

              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center mb-4 text-amber-400">
                <ShieldAlert size={24} />
              </div>

              <h3 className="text-lg font-semibold text-[#FAFAFA] mb-2">
                Save Your Notes Safely
              </h3>

              <p className="text-sm text-[#A3A3A3] leading-relaxed mb-6">
                You are currently using NoteFlow as a guest. If you want to save your notes safely and access them across all your devices, please log in with your email.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    setShowLoginModal(false);
                    openAuthModal('signin');
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-white text-black font-medium text-sm rounded-xl hover:bg-neutral-200 transition-all shadow-md shadow-white/5"
                >
                  <LogIn size={16} />
                  Sign In / Sign Up
                </button>
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="py-2.5 px-4 bg-[#1F1F1F] text-[#EDEDED] hover:bg-[#262626] font-medium text-sm rounded-xl transition-all"
                >
                  Continue as Guest
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* Sidebar ListView */}
      <motion.aside 
        initial={false}
        className={`w-full md:w-[320px] lg:w-[360px] flex-shrink-0 bg-[#0A0A0A] border-r border-[#1F1F1F] z-20 flex flex-col h-full overflow-hidden absolute inset-0 md:relative transition-transform duration-300 ease-out ${activeNoteId ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}`}
      >
        <div className="p-5 flex-shrink-0">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 px-1">
              <div className="w-6 h-6 bg-white rounded-md flex items-center justify-center shadow-sm shadow-white/10">
                <svg className="w-3.5 h-3.5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
              </div>
              <h1 className="text-sm font-semibold tracking-wide text-white">NoteFlow</h1>
            </div>
            <div className="flex items-center gap-1">
              {user ? (
                <button 
                  onClick={() => signOut(auth)}
                  className="p-2 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center rounded-xl md:rounded-lg text-[#737373] hover:text-[#EDEDED] hover:bg-[#1F1F1F] transition-all"
                  title={`Signed in as ${user.email || 'User'}. Click to sign out.`}
                >
                  <LogOut size={18} className="md:w-4 md:h-4" />
                </button>
              ) : (
                <button
                  onClick={() => openAuthModal('signin')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1F1F1F] hover:bg-[#262626] text-xs font-medium text-[#EDEDED] rounded-lg border border-[#333] transition-all"
                  title="Sign In or Create Account"
                >
                  <LogIn size={14} />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
          
          <div className="relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737373] mix-blend-plus-lighter" size={16} />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 md:py-2 bg-[#121212] text-sm md:text-sm text-[#FAFAFA] placeholder-[#737373] hover:bg-[#1A1A1A] transition-colors border border-[#1F1F1F] focus:bg-[#1A1A1A] focus:border-[#404040] outline-none rounded-xl md:rounded-lg"
            />
          </div>
          
          <div className="mt-5 md:mt-4 flex items-center justify-between">
            <h2 className="text-[11px] md:text-xs font-semibold text-[#737373] uppercase tracking-wider pl-1.5">
              {activeFolder === null ? 'All Notes' : (activeFolder === '' ? 'Uncategorized' : activeFolder)}
            </h2>
            <FolderSelect 
              activeFolder={activeFolder} 
              setActiveFolder={setActiveFolder} 
              folders={folders} 
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto w-full px-3 pb-4 scrollbar-hide">
          {filteredNotes.length === 0 ? (
            <div className="pt-10 text-center text-[#737373] text-sm font-light">
              {searchQuery ? 'No notes found' : 'No notes yet'}
            </div>
          ) : (
            <div className="flex flex-col gap-1 w-full">
              <AnimatePresence>
                {filteredNotes.map((note) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    key={note.id}
                    onClick={() => handleExitNote(note.id)}
                    className={`
                      w-full text-left p-3 rounded-lg cursor-pointer transition-all border group relative overflow-hidden
                      ${activeNoteId === note.id 
                        ? 'bg-[#1A1A1A] border-[#262626] shadow-sm' 
                        : 'bg-transparent border-transparent hover:bg-[#121212]'}
                    `}
                  >
                    <div className="flex justify-between items-start mb-1.5 gap-3">
                     <div className="flex items-center gap-2 overflow-hidden flex-1">
                        {note.isPinned && <Pin size={12} className="text-white flex-shrink-0 fill-current" />}
                        <h3 className={`font-medium text-[13px] truncate ${activeNoteId === note.id ? 'text-[#FAFAFA]' : 'text-[#EDEDED]'}`}>
                          {note.title || 'Untitled'}
                        </h3>
                     </div>
                     <span className="text-[10px] font-medium tracking-wide text-[#737373] flex-shrink-0 mt-0.5">
                       {formatDate(note.updatedAt)}
                     </span>
                    </div>
                    <p className={`text-[12px] line-clamp-2 leading-relaxed transition-colors ${activeNoteId === note.id ? 'text-[#A3A3A3]' : 'text-[#737373]'}`}>
                      {note.content.replace(/<[^>]*>?/gm, '') || 'Empty note'}
                    </p>
                    
                    {note.folder && note.folder.trim() !== '' && (
                      <div className="mt-2 flex items-center text-[10px] text-[#737373] gap-1">
                        <Folder size={10} />
                        <span>{note.folder}</span>
                      </div>
                    )}
                    
                    {/* Quick actions popup on hover */}
                    <div className="absolute right-2 top-2 opacity-0 md:group-hover:opacity-100 transition-opacity flex bg-[#262626] backdrop-blur-sm rounded-md shadow-sm border border-[#404040]">
                      <button 
                        onClick={(e) => togglePin(note.id, e)}
                        className="p-1.5 text-[#A3A3A3] hover:text-white transition-colors"
                        title={note.isPinned ? "Unpin" : "Pin"}
                      >
                        <Pin size={12} className={note.isPinned ? "fill-current text-white" : ""} />
                      </button>
                      <div className="w-[1px] bg-[#404040]"></div>
                      <button 
                        onClick={(e) => deleteNote(note.id, e)}
                        className="p-1.5 text-[#A3A3A3] hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
        
        {/* Create Note Button - Desktop */}
        <div className="hidden md:block p-4 border-t border-[#1F1F1F]">
           <button 
            onClick={createNote}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-white text-black font-medium text-sm rounded-lg hover:bg-neutral-200 transition-all shadow-sm"
          >
            <Plus size={16} />
            New Note
          </button>
        </div>

        {/* Mobile FAB */}
        <button
          onClick={createNote}
          className={`md:hidden absolute right-6 w-14 h-14 bg-white text-black rounded-full flex items-center justify-center shadow-xl hover:bg-neutral-200 transition-all duration-300 z-30 ${activeNoteId ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
          style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
          aria-label="Create New Note"
        >
          <Plus size={24} />
        </button>
      </motion.aside>

      {/* Main Content Area */}
      <main className={`flex-1 bg-[#050505] h-full absolute inset-0 md:relative flex flex-col min-w-0 z-10 transition-transform duration-300 ease-out ${activeNoteId ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}>
        {activeNote ? (
          <motion.div 
            key={activeNote.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col h-full max-w-3xl mx-auto w-full p-6 pt-8 md:pt-14 md:px-12 lg:px-20"
          >
            <div className="flex items-center justify-between mb-10 pb-4 border-b border-[#1F1F1F] gap-4">
               <div className="flex items-center gap-3">
                 <button 
                   onClick={() => handleExitNote(null)}
                   className="md:hidden p-2 min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 text-[#737373] hover:text-[#EDEDED] transition-colors rounded-xl hover:bg-[#1A1A1A]"
                   aria-label="Back to list"
                 >
                   <ChevronLeft size={24} />
                 </button>
                 <div className="flex items-center text-[11px] uppercase tracking-wider text-[#737373] font-semibold">
                    <span className="hidden sm:inline">Last edited {formatDate(activeNote.updatedAt)}</span>
                    <span className="sm:hidden">{formatDate(activeNote.updatedAt)}</span>
                 </div>
               </div>
               
               <div className="flex items-center gap-2">
                 <button 
                    onClick={() => togglePin(activeNote.id)}
                    className={`p-2 md:p-1.5 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 rounded-xl md:rounded-lg transition-all flex items-center justify-center
                      ${activeNote.isPinned 
                        ? 'bg-[#1A1A1A] text-white border border-[#262626]' 
                        : 'bg-transparent text-[#737373] border border-transparent hover:bg-[#121212] hover:text-[#EDEDED]'}`}
                    title={activeNote.isPinned ? 'Unpin' : 'Pin'}
                  >
                    <Pin size={16} className={activeNote.isPinned ? "fill-current" : ""} />
                 </button>
                 <button 
                    onClick={() => deleteNote(activeNote.id)}
                    className="p-2 md:p-1.5 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 rounded-xl md:rounded-lg bg-transparent text-[#737373] hover:bg-[#1A1A1A] hover:text-red-400 transition-all flex items-center justify-center"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                 </button>
                 <button 
                    onClick={() => handleExitNote(null)}
                    className="p-2 md:p-1.5 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 rounded-xl md:rounded-lg bg-transparent text-[#737373] hover:bg-[#1A1A1A] hover:text-[#EDEDED] transition-all flex items-center justify-center"
                    title="Close note"
                  >
                    <X size={16} />
                 </button>
               </div>
            </div>

            <input
              ref={titleInputRef}
              type="text"
              value={activeNote.title}
              onChange={(e) => updateActiveNote({ title: e.target.value })}
              placeholder="Note Title"
              className="text-4xl lg:text-5xl font-semibold text-[#FAFAFA] placeholder-[#404040] border-none outline-none bg-transparent mb-4 focus:ring-0 w-full tracking-tight"
            />
            
            <div className="flex items-center gap-2 mb-8">
              <div className="bg-[#1A1A1A] border border-[#262626] rounded-md px-2.5 py-1.5 flex items-center gap-2 text-[#A3A3A3] focus-within:border-[#404040] transition-colors">
                <Folder size={14} />
                <input 
                  type="text"
                  value={activeNote.folder || ''}
                  onChange={e => updateActiveNote({ folder: e.target.value })}
                  placeholder="Add folder..."
                  className="bg-transparent border-none outline-none text-xs text-[#EDEDED] placeholder-[#737373] w-32 focus:w-48 transition-all"
                />
              </div>
            </div>
            
            <RichTextEditor 
              noteId={activeNote.id}
              initialContent={activeNote.content}
              onChange={(content) => updateActiveNote({ content })}
            />
          </motion.div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center bg-transparent">
            <div className="text-center flex flex-col items-center">
              <div className="w-16 h-16 bg-[#0A0A0A] border border-[#1F1F1F] rounded-2xl flex items-center justify-center mb-6 text-[#737373] shadow-sm">
                <FileText size={24} strokeWidth={1.5} />
              </div>
              <h2 className="text-lg font-medium text-[#EDEDED] mb-2">No Note Selected</h2>
              <p className="text-[#737373] text-sm mb-8 max-w-[260px]">
                Create a new note or select an existing one from the sidebar.
              </p>
              <button 
                onClick={createNote}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black font-medium text-sm rounded-lg hover:bg-neutral-200 transition-all shadow-sm"
              >
                <Plus size={16} />
                New Note
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
