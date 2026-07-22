import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';

interface FolderSelectProps {
  activeFolder: string | null;
  setActiveFolder: (folder: string | null) => void;
  folders: string[];
}

export default function FolderSelect({ activeFolder, setActiveFolder, folders }: FolderSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDisplayText = () => {
    if (activeFolder === null) return 'All Notes';
    if (activeFolder === '') return 'Uncategorized';
    return activeFolder;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-transparent hover:bg-[#1A1A1A] transition-colors group"
      >
        <span className="text-sm md:text-xs text-[#A3A3A3] group-hover:text-[#EDEDED] transition-colors">
          {getDisplayText()}
        </span>
        <ChevronDown 
          size={14} 
          className={`text-[#737373] group-hover:text-[#A3A3A3] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute right-0 top-full mt-1.5 w-48 bg-[#121212] border border-[#262626] rounded-xl shadow-xl z-50 overflow-hidden"
          >
            <div className="flex flex-col p-1.5 max-h-[280px] md:max-h-[320px] overflow-y-auto scrollbar-hide">
              <button
                onClick={() => { setActiveFolder(null); setIsOpen(false); }}
                className={`flex items-center justify-between w-full px-3 py-3 md:py-2 text-left text-sm rounded-lg md:rounded-md transition-colors ${
                  activeFolder === null ? 'bg-[#1A1A1A] text-white' : 'text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#EDEDED]'
                }`}
              >
                All Notes
                {activeFolder === null && <Check size={14} className="text-white" />}
              </button>
              
              <button
                onClick={() => { setActiveFolder(''); setIsOpen(false); }}
                className={`flex items-center justify-between w-full px-3 py-3 md:py-2 text-left text-sm rounded-lg md:rounded-md transition-colors ${
                  activeFolder === '' ? 'bg-[#1A1A1A] text-white' : 'text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#EDEDED]'
                }`}
              >
                Uncategorized
                {activeFolder === '' && <Check size={14} className="text-white" />}
              </button>

              {folders.length > 0 && (
                <>
                  <div className="h-px bg-[#262626] my-1.5 mx-2" />
                  {folders.map(f => (
                    <button
                      key={f}
                      onClick={() => { setActiveFolder(f); setIsOpen(false); }}
                      className={`flex items-center justify-between w-full px-3 py-3 md:py-2 text-left text-sm rounded-lg md:rounded-md transition-colors ${
                        activeFolder === f ? 'bg-[#1A1A1A] text-white' : 'text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#EDEDED]'
                      }`}
                    >
                      <span className="truncate pr-2">{f}</span>
                      {activeFolder === f && <Check size={14} className="text-white flex-shrink-0" />}
                    </button>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
