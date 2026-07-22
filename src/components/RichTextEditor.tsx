import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Italic, Underline as UnderlineIcon, List, Undo, Redo, Code, Highlighter, Link as LinkIcon } from 'lucide-react';
import { useEffect, useCallback } from 'react';

interface RichTextEditorProps {
  noteId: string;
  initialContent: string;
  onChange: (content: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({ noteId, initialContent, onChange, placeholder = 'Start typing your note here...' }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight.configure({
        multicolor: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-white underline decoration-[#404040] hover:decoration-white transition-colors',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'tiptap outline-none text-[#A3A3A3] text-lg leading-relaxed focus:ring-0 p-0 h-full min-h-full cursor-text',
      },
    },
  });

  // Update editor content when active note changes
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      const currentHTML = editor.getHTML();
      const isCurrentEmpty = currentHTML === '' || currentHTML === '<p></p>';
      const isInitialEmpty = initialContent === '' || initialContent === '<p></p>';
      
      if (isCurrentEmpty && isInitialEmpty) return;
      if (currentHTML !== initialContent) {
        editor.commands.setContent(initialContent, { emitUpdate: false });
      }
    }
  }, [noteId, editor]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);

    // cancelled
    if (url === null) {
      return;
    }

    // empty
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    // update link
    let formattedUrl = url;
    if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) {
      formattedUrl = `https://${url}`;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: formattedUrl }).run();
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full relative">
      <div className="flex items-center gap-1 mb-6 pb-3 border-b border-[#1F1F1F] overflow-x-auto scrollbar-hide">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('bold') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Bold"
        >
          <Bold size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('italic') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Italic"
        >
          <Italic size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('underline') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Underline"
        >
          <UnderlineIcon size={18} />
        </button>
        <div className="w-[1px] h-6 md:h-4 bg-[#262626] mx-1 md:mx-2"></div>
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('bulletList') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Bullet List"
        >
          <List size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('codeBlock') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Code Block"
        >
          <Code size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('highlight') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Highlight"
        >
          <Highlighter size={18} />
        </button>
        <button
          onClick={setLink}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${editor.isActive('link') ? 'bg-[#1A1A1A] text-white border border-[#262626]' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Link"
        >
          <LinkIcon size={18} />
        </button>
        <div className="w-[1px] h-6 md:h-4 bg-[#262626] mx-1 md:mx-2"></div>
        <button
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${!editor.can().undo() ? 'text-[#303030] cursor-not-allowed' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Undo"
        >
          <Undo size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`p-2 min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${!editor.can().redo() ? 'text-[#303030] cursor-not-allowed' : 'text-[#737373] border border-transparent hover:text-[#EDEDED] hover:bg-[#121212]'}`}
          title="Redo"
        >
          <Redo size={18} />
        </button>
      </div>
      <div 
        className="flex-1 overflow-y-auto overflow-x-hidden w-full cursor-text" 
        onClick={() => {
           if (editor) {
             editor.commands.focus();
           }
        }}
      >
        <EditorContent editor={editor} className="min-h-[200px] h-full" />
      </div>
    </div>
  );
}
