import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  BookMarked,
  CheckSquare,
  Copy,
  Download,
  FilePlus2,
  FolderPlus,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Pin,
  RotateCcw,
  Search,
  Star,
  Table,
  Trash2,
  Underline,
  Upload,
} from 'lucide-react';
import { createUid, useStudy } from '../context/StudyContext';
import type { StudyNote } from '../types/study';
import { toDateKey } from '../utils/studyLogic';

export const StudySpaceModule: React.FC = () => {
  const {
    subjects,
    chapters,
    notebooks,
    notes,
    flashcardDecks,
    upsertRecord,
    removeRecord,
    requestConfirm,
    notify,
    formatDateLabel,
  } = useStudy();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [selectedNotebookId, setSelectedNotebookId] = useState<string>('all');
  const [viewFilter, setViewFilter] = useState<'all' | 'pinned' | 'favourites' | 'recent' | 'trash'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  // Notebook creator
  const [newNbTitle, setNewNbTitle] = useState('');
  const [newNbSubjectId, setNewNbSubjectId] = useState(subjects[0]?.id ?? '');
  const [showNbForm, setShowNbForm] = useState(false);

  // Note editor local state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteTagsInput, setNoteTagsInput] = useState('');
  const [noteSubjectId, setNoteSubjectId] = useState(subjects[0]?.id ?? '');
  const [noteChapterId, setNoteChapterId] = useState('');
  const [autosaveStatus, setAutosaveStatus] = useState<'Saved' | 'Saving...'>('Saved');
  const editorRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Note-to-Revision Converter state
  const [converterOpen, setConverterOpen] = useState(false);
  const [selectedExcerpt, setSelectedExcerpt] = useState('');
  const [convQuestion, setConvQuestion] = useState('');
  const [convAnswer, setConvAnswer] = useState('');
  const [convType, setConvType] = useState<'flashcard' | 'question' | 'revision-point'>('flashcard');

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId]
  );

  // Populate editor when activeNoteId changes
  useEffect(() => {
    if (!activeNote) return;
    setNoteTitle(activeNote.title);
    setNoteTagsInput(activeNote.tags.join(', '));
    setNoteSubjectId(activeNote.subjectId);
    setNoteChapterId(activeNote.chapterId ?? '');
    if (editorRef.current && editorRef.current.innerHTML !== activeNote.htmlContent) {
      editorRef.current.innerHTML = activeNote.htmlContent;
    }
  }, [activeNoteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredNotes = useMemo(() => {
    return notes
      .filter((n) => {
        if (viewFilter === 'trash') return Boolean(n.deletedAt);
        if (n.deletedAt) return false;
        if (viewFilter === 'pinned' && !n.pinned) return false;
        if (viewFilter === 'favourites' && !n.favourite) return false;
        if (selectedSubjectId !== 'all' && n.subjectId !== selectedSubjectId) return false;
        if (selectedNotebookId !== 'all' && n.notebookId !== selectedNotebookId) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            n.title.toLowerCase().includes(q) ||
            n.plainText.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (viewFilter === 'recent') return b.updatedAt.localeCompare(a.updatedAt);
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [notes, viewFilter, selectedSubjectId, selectedNotebookId, searchQuery]);

  const handleCreateNotebook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNbTitle.trim()) return;
    const nb = {
      id: createUid('nb'),
      title: newNbTitle.trim(),
      subjectId: newNbSubjectId || subjects[0]?.id || '',
      createdAt: new Date().toISOString(),
    };
    await upsertRecord('notebooks', nb);
    setNewNbTitle('');
    setShowNbForm(false);
    setSelectedNotebookId(nb.id);
    notify('Notebook Created', `"${nb.title}" is ready.`, 'success');
  };

  const handleCreateNote = async () => {
    let nbId = selectedNotebookId !== 'all' ? selectedNotebookId : notebooks[0]?.id;
    const subjId =
      selectedSubjectId !== 'all' ? selectedSubjectId : subjects[0]?.id || '';
    if (!nbId) {
      nbId = createUid('nb');
      await upsertRecord('notebooks', {
        id: nbId,
        title: 'General Notebook',
        subjectId: subjId,
        createdAt: new Date().toISOString(),
      });
    }
    const now = new Date().toISOString();
    const note: StudyNote = {
      id: createUid('note'),
      notebookId: nbId,
      subjectId: subjId,
      title: 'Untitled Study Note',
      htmlContent: '<p>Start writing your study notes here...</p>',
      plainText: 'Start writing your study notes here...',
      tags: [],
      pinned: false,
      favourite: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await upsertRecord('notes', note);
    setViewFilter('all');
    setActiveNoteId(note.id);
  };

  const persistCurrentNote = async (overrides?: Partial<StudyNote>) => {
    if (!activeNote) return;
    setAutosaveStatus('Saving...');
    const html = editorRef.current ? editorRef.current.innerHTML : activeNote.htmlContent;
    const plain = editorRef.current ? editorRef.current.innerText : activeNote.plainText;
    const parsedTags = noteTagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const updated: StudyNote = {
      ...activeNote,
      title: noteTitle.trim() || 'Untitled Note',
      subjectId: noteSubjectId,
      chapterId: noteChapterId || undefined,
      htmlContent: html,
      plainText: plain,
      tags: parsedTags,
      updatedAt: new Date().toISOString(),
      ...overrides,
    };
    await upsertRecord('notes', updated);
    setAutosaveStatus('Saved');
  };

  // Debounced autosave when title/tags/subject change
  useEffect(() => {
    if (!activeNote) return;
    const timer = window.setTimeout(() => {
      void persistCurrentNote();
    }, 650);
    return () => window.clearTimeout(timer);
  }, [noteTitle, noteTagsInput, noteSubjectId, noteChapterId]); // eslint-disable-line react-hooks/exhaustive-deps

  const execFormat = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    void persistCurrentNote();
  };

  const insertChecklistItem = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(
      'insertHTML',
      false,
      '<div style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input type="checkbox" /> <span>Checklist item</span></div>'
    );
    void persistCurrentNote();
  };

  const insertTable = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(
      'insertHTML',
      false,
      '<table><thead><tr><th>Concept</th><th>Summary</th></tr></thead><tbody><tr><td>Key Point</td><td>Explanation</td></tr></tbody></table><p><br/></p>'
    );
    void persistCurrentNote();
  };

  const handleDuplicateNote = async (note: StudyNote) => {
    const now = new Date().toISOString();
    const copy: StudyNote = {
      ...note,
      id: createUid('note'),
      title: `${note.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await upsertRecord('notes', copy);
    setActiveNoteId(copy.id);
    notify('Note Duplicated', `Created "${copy.title}".`, 'success');
  };

  const moveNoteToTrash = async (note: StudyNote) => {
    await upsertRecord('notes', {
      ...note,
      deletedAt: new Date().toISOString(),
    });
    if (activeNoteId === note.id) setActiveNoteId(null);
    notify('Moved to Recycle Bin', `"${note.title}" can be restored from Recycle Bin.`, 'info');
  };

  const restoreNote = async (note: StudyNote) => {
    await upsertRecord('notes', {
      ...note,
      deletedAt: null,
      updatedAt: new Date().toISOString(),
    });
    notify('Note Restored', `"${note.title}" is back in your notebook.`, 'success');
  };

  const permanentlyDeleteNote = (note: StudyNote) => {
    requestConfirm({
      title: 'Delete Note Permanently',
      description: `Are you sure you want to permanently delete "${note.title}"? This action cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      danger: true,
      onConfirm: async () => {
        await removeRecord('notes', note.id);
        if (activeNoteId === note.id) setActiveNoteId(null);
        notify('Note Deleted', 'Removed permanently.', 'info');
      },
    });
  };

  const exportActiveNote = () => {
    if (!activeNote) return;
    const md = `# ${noteTitle}\n\nSubject: ${
      subjects.find((s) => s.id === noteSubjectId)?.name ?? 'General'
    }\nTags: ${noteTagsInput}\n\n${editorRef.current?.innerText ?? activeNote.plainText}`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(noteTitle || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const now = new Date().toISOString();
    let nbId = notebooks[0]?.id;
    const subjId = subjects[0]?.id || '';
    if (!nbId) {
      nbId = createUid('nb');
      await upsertRecord('notebooks', {
        id: nbId,
        title: 'Imported Notes',
        subjectId: subjId,
        createdAt: now,
      });
    }
    const cleanTitle = file.name.replace(/\.(md|txt|json)$/i, '');
    const safeHtml = text
      .split('\n')
      .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
      .join('');
    const imported: StudyNote = {
      id: createUid('note'),
      notebookId: nbId,
      subjectId: subjId,
      title: cleanTitle,
      htmlContent: safeHtml,
      plainText: text,
      tags: ['imported'],
      pinned: false,
      favourite: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await upsertRecord('notes', imported);
    setActiveNoteId(imported.id);
    notify('Note Imported', `"${cleanTitle}" imported into My Study Space.`, 'success');
    e.target.value = '';
  };

  const openNoteToRevision = () => {
    const selection = window.getSelection()?.toString().trim() ?? '';
    const fallback = editorRef.current?.innerText.trim() ?? activeNote?.plainText ?? '';
    const chosen = selection || fallback.slice(0, 300);
    setSelectedExcerpt(chosen);
    setConvAnswer(chosen);
    setConvQuestion(noteTitle ? `Explain key point from "${noteTitle}"` : '');
    setConverterOpen(true);
  };

  const handleSaveConvertedItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convQuestion.trim() || !convAnswer.trim()) {
      notify('Validation Error', 'Enter both a question/prompt and answer/point.', 'warning');
      return;
    }
    const now = new Date().toISOString();
    if (convType === 'flashcard') {
      let deckId = flashcardDecks.find((d) => d.subjectId === noteSubjectId)?.id;
      if (!deckId) {
        deckId = createUid('deck');
        const subjName = subjects.find((s) => s.id === noteSubjectId)?.name ?? 'General';
        await upsertRecord('flashcardDecks', {
          id: deckId,
          title: `${subjName} Revision Deck`,
          subjectId: noteSubjectId,
          dailyGoal: 15,
          createdAt: now,
        });
      }
      await upsertRecord('flashcards', {
        id: createUid('card'),
        deckId,
        subjectId: noteSubjectId,
        chapterId: noteChapterId || undefined,
        front: convQuestion.trim(),
        back: convAnswer.trim(),
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 0,
        lapses: 0,
        nextReviewDate: toDateKey(),
        createdAt: now,
      });
      notify('Flashcard Created', 'Added to Memory Lab deck.', 'success');
    } else if (convType === 'question') {
      await upsertRecord('questions', {
        id: createUid('q'),
        subjectId: noteSubjectId,
        chapterId: noteChapterId || undefined,
        prompt: convQuestion.trim(),
        type: 'short',
        marks: 2,
        answerText: convAnswer.trim(),
        important: true,
        createdAt: now,
      });
      notify('Question Added', 'Saved to Exam Centre Question Bank.', 'success');
    } else {
      // Revision point appended cleanly into note
      if (editorRef.current) {
        editorRef.current.innerHTML += `<p><strong>Revision Point — ${convQuestion.trim()}:</strong> ${convAnswer.trim()}</p>`;
        await persistCurrentNote();
      }
      notify('Revision Point Saved', 'Added to your note.', 'success');
    }
    setConverterOpen(false);
    setConvQuestion('');
    setConvAnswer('');
  };

  const subjectChapters = useMemo(
    () => chapters.filter((c) => c.subjectId === noteSubjectId),
    [chapters, noteSubjectId]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Study Space</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Organize notebooks, folders, rich study notes, and convert your own notes into revision cards
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNbForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Notebook
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <Upload className="h-3.5 w-3.5" />
            Import Note
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".txt,.md,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleCreateNote}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Note
          </button>
        </div>
      </div>

      {showNbForm && (
        <form
          onSubmit={handleCreateNotebook}
          className="flex flex-wrap items-end gap-3 rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold mb-1">Notebook Title</label>
            <input
              type="text"
              value={newNbTitle}
              onChange={(e) => setNewNbTitle(e.target.value)}
              placeholder="e.g. Organic Chemistry Notes"
              className="w-full rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subject</label>
            <select
              value={newNbSubjectId}
              onChange={(e) => setNewNbSubjectId(e.target.value)}
              className="rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Create Notebook
          </button>
        </form>
      )}

      {/* Workspace Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Navigation & Note List */}
        <div
          className="lg:col-span-4 rounded-2xl border p-4 space-y-4"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes or tags..."
              className="w-full rounded-xl border pl-9 pr-3 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1">
            {(
              [
                ['all', 'All'],
                ['pinned', 'Pinned'],
                ['favourites', 'Favourites'],
                ['recent', 'Recent'],
                ['trash', 'Recycle Bin'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewFilter(id)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor:
                    viewFilter === id ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                  color: viewFilter === id ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Folder Filters */}
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter by subject"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="rounded-xl border px-2.5 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by notebook"
              value={selectedNotebookId}
              onChange={(e) => setSelectedNotebookId(e.target.value)}
              className="rounded-xl border px-2.5 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
            >
              <option value="all">All Notebooks</option>
              {notebooks.map((nb) => (
                <option key={nb.id} value={nb.id}>
                  {nb.title}
                </option>
              ))}
            </select>
          </div>

          {/* Notes List */}
          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredNotes.length === 0 ? (
              <div className="rounded-xl border border-dashed p-5 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                {viewFilter === 'trash'
                  ? 'Recycle bin is empty.'
                  : 'No notes match this filter yet. Click "New Note" to begin writing.'}
              </div>
            ) : (
              filteredNotes.map((note) => {
                const subj = subjects.find((s) => s.id === note.subjectId);
                const isSelected = activeNoteId === note.id;
                return (
                  <div
                    key={note.id}
                    className="rounded-xl border p-3 transition-colors"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-light-sage)' : 'var(--bg-canvas)',
                      borderColor: isSelected ? 'var(--accent-secondary)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveNoteId(note.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-bold">{note.title}</div>
                        <p className="mt-0.5 line-clamp-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {note.plainText || 'Empty note'}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          <span>{subj?.name ?? 'General'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateLabel(note.updatedAt)}</span>
                        </div>
                      </button>

                      {note.deletedAt ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => restoreNote(note)}
                            aria-label={`Restore ${note.title}`}
                            className="rounded-lg p-1.5 hover:bg-black/5"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => permanentlyDeleteNote(note)}
                            aria-label={`Delete ${note.title} permanently`}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => upsertRecord('notes', { ...note, pinned: !note.pinned })}
                            aria-label={`Pin ${note.title}`}
                            className={`rounded p-1 ${note.pinned ? 'text-emerald-800' : 'opacity-45 hover:opacity-100'}`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => upsertRecord('notes', { ...note, favourite: !note.favourite })}
                            aria-label={`Favourite ${note.title}`}
                            className={`rounded p-1 ${note.favourite ? 'text-amber-600' : 'opacity-45 hover:opacity-100'}`}
                          >
                            <Star className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Rich-Text Note Editor */}
        <div
          className="lg:col-span-8 rounded-2xl border p-5 flex flex-col min-h-[600px]"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
        >
          {!activeNote ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center p-6">
              <BookMarked className="h-12 w-12 opacity-35 mb-3" />
              <h2 className="text-lg font-bold">Select or Create a Note</h2>
              <p className="mt-1 max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
                Write formatted study notes with tables, checklists, highlights, and tags—or convert excerpts directly into flashcards and exam questions.
              </p>
              <button
                type="button"
                onClick={handleCreateNote}
                className="mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Create Your First Note
              </button>
            </div>
          ) : (
            <>
              {/* Note Metadata Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  aria-label="Note title"
                  className="min-w-[220px] flex-1 bg-transparent text-xl font-extrabold outline-none"
                />
                <div className="flex items-center gap-2 text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>{autosaveStatus}</span>
                  <button
                    type="button"
                    onClick={() => handleDuplicateNote(activeNote)}
                    aria-label="Duplicate note"
                    className="rounded-lg border p-1.5 hover:bg-black/5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={exportActiveNote}
                    aria-label="Export note as Markdown"
                    className="rounded-lg border p-1.5 hover:bg-black/5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveNoteToTrash(activeNote)}
                    aria-label="Move note to Recycle Bin"
                    className="rounded-lg border p-1.5 text-red-600 hover:bg-red-50"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Subject, Chapter, Tags Row */}
              <div className="grid grid-cols-1 gap-2.5 py-3 sm:grid-cols-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <select
                  aria-label="Note subject"
                  value={noteSubjectId}
                  onChange={(e) => setNoteSubjectId(e.target.value)}
                  className="rounded-xl border px-3 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Note chapter"
                  value={noteChapterId}
                  onChange={(e) => setNoteChapterId(e.target.value)}
                  className="rounded-xl border px-3 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                >
                  <option value="">No Chapter Folder</option>
                  {subjectChapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={noteTagsInput}
                  onChange={(e) => setNoteTagsInput(e.target.value)}
                  placeholder="Tags (comma-separated)"
                  className="rounded-xl border px-3 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>

              {/* Rich Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 py-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <button type="button" onClick={() => execFormat('bold')} title="Bold" aria-label="Bold" className="rounded-lg p-1.5 hover:bg-black/5"><Bold className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('italic')} title="Italic" aria-label="Italic" className="rounded-lg p-1.5 hover:bg-black/5"><Italic className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('underline')} title="Underline" aria-label="Underline" className="rounded-lg p-1.5 hover:bg-black/5"><Underline className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('formatBlock', 'H1')} title="Heading 1" aria-label="Heading 1" className="rounded-lg p-1.5 hover:bg-black/5"><Heading1 className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('formatBlock', 'H2')} title="Heading 2" aria-label="Heading 2" className="rounded-lg p-1.5 hover:bg-black/5"><Heading2 className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('insertUnorderedList')} title="Bullet List" aria-label="Bullet List" className="rounded-lg p-1.5 hover:bg-black/5"><List className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('insertOrderedList')} title="Numbered List" aria-label="Numbered List" className="rounded-lg p-1.5 hover:bg-black/5"><ListOrdered className="h-4 w-4" /></button>
                <button type="button" onClick={() => execFormat('hiliteColor', '#F5EACB')} title="Highlight Yellow" aria-label="Highlight text" className="rounded-lg p-1.5 hover:bg-black/5"><Highlighter className="h-4 w-4" /></button>
                <label className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs cursor-pointer hover:bg-black/5">
                  <span>Color</span>
                  <input
                    type="color"
                    defaultValue="#183D2E"
                    onChange={(e) => execFormat('foreColor', e.target.value)}
                    className="h-4 w-4 border-0 bg-transparent p-0"
                  />
                </label>
                <button type="button" onClick={insertChecklistItem} title="Insert Checklist Item" aria-label="Insert Checklist Item" className="rounded-lg p-1.5 hover:bg-black/5"><CheckSquare className="h-4 w-4" /></button>
                <button type="button" onClick={insertTable} title="Insert Table" aria-label="Insert Table" className="rounded-lg p-1.5 hover:bg-black/5"><Table className="h-4 w-4" /></button>

                <button
                  type="button"
                  onClick={openNoteToRevision}
                  className="ml-auto rounded-xl px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-light-sage)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  Convert to Revision Card
                </button>
              </div>

              {/* Editable Surface */}
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={() => {
                  setAutosaveStatus('Saving...');
                  window.setTimeout(() => {
                    void persistCurrentNote();
                  }, 300);
                }}
                className="study-editor-content mt-3 flex-1 rounded-xl border p-4 text-sm leading-relaxed outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  minHeight: '340px',
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Note-to-Revision Converter Modal */}
      {converterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-xl"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-lg font-bold">Note-to-Revision Converter</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Turn your selected note content into a Flashcard, Question Bank entry, or Revision Point.
            </p>
            {selectedExcerpt && (
              <div className="mt-3 rounded-xl p-3 text-xs max-h-24 overflow-y-auto" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <strong>Selected Note Excerpt:</strong> {selectedExcerpt}
              </div>
            )}

            <form onSubmit={handleSaveConvertedItem} className="mt-4 space-y-3">
              <div className="flex gap-2">
                {(['flashcard', 'question', 'revision-point'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setConvType(t)}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold capitalize"
                    style={{
                      backgroundColor: convType === t ? 'var(--accent-primary)' : 'var(--accent-light-sage)',
                      color: convType === t ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    {t.replace('-', ' ')}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Question / Prompt / Key Term</label>
                <input
                  type="text"
                  value={convQuestion}
                  onChange={(e) => setConvQuestion(e.target.value)}
                  placeholder="Enter your revision question..."
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Answer / Revision Point</label>
                <textarea
                  rows={4}
                  value={convAnswer}
                  onChange={(e) => setConvAnswer(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConverterOpen(false)}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Save Revision Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
