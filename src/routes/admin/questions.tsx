import React, { useState, useEffect, useRef } from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArcadeButton } from '../../components/ArcadeButton';
import {
  Plus,
  Trash2,
  Edit3,
  Save,
  CheckCircle2,
  Code2,
  Check,
  X,
  Sparkles,
  Copy,
  ArrowDown,
  Layers
} from 'lucide-react';
import { AdminQuizState, AdminQuestion } from '../../types';
import { playRetroSound } from '../../lib/audio';

interface AdminQuestionsProps {
  adminState: AdminQuizState;
  onUpdateQuestionsList: (questions: AdminQuestion[]) => void;
  onNavigate: (route: string) => void;
}

export const AdminQuestionsScreen: React.FC<AdminQuestionsProps> = ({
  adminState,
  onUpdateQuestionsList,
  onNavigate,
}) => {
  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3>(1);
  const [questions, setQuestions] = useState<AdminQuestion[]>(adminState.questions);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [savedMessage, setSavedMessage] = useState('QUESTION REPOSITORY COMMITTED TO MEMORY');

  // Form state for current edited question
  const [editingForm, setEditingForm] = useState<AdminQuestion | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  // Sync state if props change externally
  useEffect(() => {
    setQuestions(adminState.questions);
  }, [adminState.questions]);

  const stageQuestions = questions.filter((q) => q.stageNumber === selectedStage);

  const handleStartEdit = (q: AdminQuestion) => {
    setEditingQId(q.id);
    setEditingForm({ ...q, options: [...q.options] as [string, string, string, string] });
    playRetroSound('select');

    // Scroll to editor
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  const handleSaveCurrentEdit = () => {
    if (!editingForm) return;

    // Validate prompt and options
    if (!editingForm.prompt.trim()) {
      alert('Question prompt cannot be empty.');
      return;
    }

    const updated = questions.map((q) => (q.id === editingForm.id ? editingForm : q));
    setQuestions(updated);
    onUpdateQuestionsList(updated);
    setSavedMessage(`QUESTION ${editingForm.questionNumber} (${editingForm.id}) SAVED & COMMITTED`);
    setEditingQId(null);
    setEditingForm(null);
    setSavedSuccess(true);
    playRetroSound('powerup');
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleSaveAll = () => {
    let updated = [...questions];
    if (editingForm) {
      updated = questions.map((q) => (q.id === editingForm.id ? editingForm : q));
      setQuestions(updated);
      setEditingQId(null);
      setEditingForm(null);
    }
    onUpdateQuestionsList(updated);
    setSavedMessage('ALL QUESTIONS COMMITTED & PERSISTED TO STATE');
    setSavedSuccess(true);
    playRetroSound('powerup');
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Keyboard shortcut Ctrl+S or Cmd+S to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (editingForm) {
          handleSaveCurrentEdit();
        } else {
          handleSaveAll();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingForm, questions]);

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this question?')) {
      const updated = questions.filter((q) => q.id !== id);
      setQuestions(updated);
      onUpdateQuestionsList(updated);
      if (editingQId === id) {
        setEditingQId(null);
        setEditingForm(null);
      }
      playRetroSound('select');
    }
  };

  const handleDuplicate = (q: AdminQuestion) => {
    const newId = `Q_S${selectedStage}_${Date.now()}`;
    const newQ: AdminQuestion = {
      ...q,
      id: newId,
      questionNumber: stageQuestions.length + 1,
      prompt: `${q.prompt} (COPY)`,
      options: [...q.options] as [string, string, string, string],
    };

    const updated = [...questions, newQ];
    setQuestions(updated);
    onUpdateQuestionsList(updated);
    setEditingQId(newId);
    setEditingForm(newQ);
    playRetroSound('coin');
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  const handleAddNew = () => {
    const newId = `Q_S${selectedStage}_${Date.now()}`;
    const newQ: AdminQuestion = {
      id: newId,
      stageNumber: selectedStage,
      questionNumber: stageQuestions.length + 1,
      prompt: 'New Technical Architecture Question Prompt...',
      options: ['Option Alpha', 'Option Bravo', 'Option Charlie', 'Option Delta'],
      correctOptionIndex: 0,
      explanation: 'Explanation for operator evaluation and participants review.',
      category: 'SYSTEM DESIGN',
      points: selectedStage === 3 ? 2 : 1,
      negativePoints: selectedStage === 3 ? 1 : 0,
    };

    const updated = [...questions, newQ];
    setQuestions(updated);
    onUpdateQuestionsList(updated);
    setEditingQId(newId);
    setEditingForm(newQ);
    playRetroSound('coin');

    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  return (
    <div id="admin-questions-repo" className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="font-arcade text-xl text-[#00f3ff] text-glow-cyan">
            QUESTION REPOSITORY & ANSWER KEYS
          </h2>
          <p className="font-tech text-xs sm:text-sm text-slate-400">
            MANAGE SANITIZED PROMPTS, CODE SNIPPETS, AND EVALUATION WEIGHTS (PRESS CTRL+S TO SAVE)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editingForm && (
            <ArcadeButton
              variant="green"
              size="md"
              onClick={handleSaveCurrentEdit}
              sound="powerup"
              className="shadow-[0_0_15px_#00ff66]"
            >
              <Save className="w-4 h-4 mr-1.5" />
              SAVE ACTIVE QUESTION
            </ArcadeButton>
          )}

          <ArcadeButton variant="cyan" size="md" onClick={handleSaveAll} sound="powerup">
            <Save className="w-4 h-4 mr-1.5" />
            SAVE ALL CHANGES
          </ArcadeButton>

          <ArcadeButton variant="magenta" size="md" onClick={handleAddNew} sound="coin">
            <Plus className="w-4 h-4 mr-1" />
            ADD NEW QUESTION
          </ArcadeButton>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-green-950/90 border-2 border-[#00ff66] text-[#00ff66] font-tech text-xs sm:text-sm font-bold flex items-center justify-between shadow-[0_0_20px_rgba(0,255,102,0.4)] animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0 animate-bounce" />
            <span>{savedMessage}</span>
          </div>
          <span className="font-arcade text-[10px] text-green-300">LIVE SYNCED</span>
        </div>
      )}

      {/* Stage Selector Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        {([1, 2, 3] as const).map((sNum) => {
          const count = questions.filter((q) => q.stageNumber === sNum).length;
          const isSel = selectedStage === sNum;
          return (
            <button
              key={sNum}
              onClick={() => {
                if (editingForm) {
                  if (confirm('You have unsaved changes in the editor. Save them now?')) {
                    handleSaveCurrentEdit();
                  }
                }
                setSelectedStage(sNum);
                setEditingQId(null);
                setEditingForm(null);
                playRetroSound('select');
              }}
              className={`
                px-4 py-2 font-arcade text-xs transition-all cursor-pointer whitespace-nowrap border-b-2
                ${
                  isSel
                    ? sNum === 1
                      ? 'border-[#00f3ff] bg-[#00f3ff]/15 text-[#00f3ff] text-glow-cyan'
                      : sNum === 2
                      ? 'border-[#ffe600] bg-[#ffe600]/15 text-[#ffe600] text-glow-yellow'
                      : 'border-[#ff3344] bg-[#ff3344]/15 text-[#ff3344] text-glow-red'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }
              `}
            >
              STAGE {sNum} // {sNum === 1 ? 'BOOT (30 Q)' : sNum === 2 ? 'SPEED RUN (30 Q)' : 'FINAL BOSS (25 Q)'} ({count})
            </button>
          );
        })}
      </div>

      {/* Questions List and Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Main: Questions Cards List */}
        <div className={editingForm ? 'lg:col-span-6 space-y-4' : 'lg:col-span-12 space-y-4'}>
          <div className="flex items-center justify-between font-arcade text-xs text-slate-400 pb-1">
            <span>STAGE {selectedStage} QUESTIONS ({stageQuestions.length})</span>
            {editingForm && (
              <span className="text-magenta-400 animate-pulse">
                EDITING: {editingForm.id}
              </span>
            )}
          </div>

          {stageQuestions.map((q, idx) => {
            const isEditing = editingQId === q.id;
            return (
              <ArcadeCard
                key={q.id}
                accent={isEditing ? 'magenta' : selectedStage === 3 ? 'red' : selectedStage === 2 ? 'yellow' : 'cyan'}
                title={`Q${idx + 1}: ${q.category || 'TECHNICAL'}`}
                subtitle={isEditing ? '⚡ CURRENTLY BEING EDITED' : undefined}
                headerRight={
                  <div className="flex items-center gap-2">
                    <span className="font-tech text-xs text-yellow-300">
                      +{q.points} PTS {q.negativePoints ? `(-${q.negativePoints} PTS)` : ''}
                    </span>
                    <button
                      onClick={() => handleStartEdit(q)}
                      className={`p-1.5 rounded cursor-pointer transition-colors ${
                        isEditing
                          ? 'bg-magenta-500 text-white shadow-[0_0_10px_#ff007f]'
                          : 'text-cyan-300 hover:bg-cyan-950/60 hover:text-white'
                      }`}
                      title="Edit question in builder"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDuplicate(q)}
                      className="p-1.5 text-yellow-400 hover:bg-yellow-950/60 hover:text-white cursor-pointer rounded transition-colors"
                      title="Duplicate question"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(q.id)}
                      className="p-1.5 text-red-400 hover:bg-red-950/60 hover:text-white cursor-pointer rounded transition-colors"
                      title="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                }
                className={isEditing ? 'ring-2 ring-magenta-500 bg-[#160724]' : ''}
              >
                <div className="space-y-3">
                  <p className="font-sans text-sm text-slate-100 font-medium leading-relaxed">{q.prompt}</p>

                  {q.codeSnippet && (
                    <pre className="p-2.5 bg-black border border-slate-800 font-mono text-xs text-green-400 overflow-x-auto max-h-48">
                      {q.codeSnippet}
                    </pre>
                  )}

                  {/* 4 Options Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-tech text-xs">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.correctOptionIndex === optIdx;
                      return (
                        <div
                          key={optIdx}
                          className={`p-2 border flex items-center justify-between ${
                            isCorrect
                              ? 'bg-green-950/60 border-green-500 text-green-300 font-bold'
                              : 'bg-black/40 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            {['A', 'B', 'C', 'D'][optIdx]}: {opt}
                          </span>
                          {isCorrect && <Check className="w-3.5 h-3.5 text-green-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="text-[11px] font-tech text-slate-400 bg-black/30 p-2 border-l-2 border-cyan-500">
                      <strong>Evaluation Key:</strong> {q.explanation}
                    </div>
                  )}

                  {/* Quick Edit Trigger Bar inside card */}
                  {!isEditing && (
                    <div className="pt-2 border-t border-slate-800 flex justify-end">
                      <button
                        onClick={() => handleStartEdit(q)}
                        className="font-arcade text-[10px] text-cyan-300 hover:text-cyan-100 flex items-center gap-1.5 cursor-pointer py-1 px-2 hover:bg-cyan-950/40 border border-transparent hover:border-cyan-800 rounded"
                      >
                        <Edit3 className="w-3 h-3" />
                        EDIT THIS QUESTION
                      </button>
                    </div>
                  )}
                </div>
              </ArcadeCard>
            );
          })}

          {stageQuestions.length === 0 && (
            <div className="p-8 text-center bg-[#100a20] border-2 border-dashed border-slate-700 text-slate-400 font-tech space-y-3">
              <p>NO QUESTIONS IN STAGE {selectedStage}.</p>
              <ArcadeButton variant="green" size="md" onClick={handleAddNew} sound="coin">
                <Plus className="w-4 h-4 mr-1.5" />
                CREATE FIRST QUESTION
              </ArcadeButton>
            </div>
          )}
        </div>

        {/* Right: Active Question Editor */}
        {editingForm && (
          <div className="lg:col-span-6" ref={editorRef}>
            <div className="sticky top-16 space-y-4">
              <ArcadeCard
                accent="magenta"
                title={`EDIT QUESTION // ${editingForm.id}`}
                subtitle={`STAGE ${editingForm.stageNumber} • POSITION Q${editingForm.questionNumber}`}
                headerRight={
                  <div className="flex items-center gap-2">
                    <ArcadeButton
                      variant="green"
                      size="sm"
                      onClick={handleSaveCurrentEdit}
                      sound="powerup"
                      className="shadow-[0_0_10px_#00ff66]"
                    >
                      <Save className="w-3.5 h-3.5 mr-1" />
                      SAVE
                    </ArcadeButton>
                    <button
                      onClick={() => {
                        setEditingQId(null);
                        setEditingForm(null);
                      }}
                      className="font-arcade text-xs text-slate-400 hover:text-white px-2 py-1 bg-black/50 border border-slate-700 cursor-pointer"
                      title="Discard & Close"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                }
              >
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveCurrentEdit();
                  }}
                  className="space-y-4"
                >
                  {/* Category & Points */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-arcade text-[10px] text-magenta-300">CATEGORY</label>
                      <input
                        type="text"
                        value={editingForm.category}
                        onChange={(e) =>
                          setEditingForm({ ...editingForm, category: e.target.value })
                        }
                        placeholder="e.g. NETWORKING"
                        className="w-full bg-black/70 border border-slate-700 font-tech text-xs text-white p-2 focus:border-magenta-400 outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-arcade text-[10px] text-green-300">PTS (CORRECT)</label>
                      <input
                        type="number"
                        value={editingForm.points}
                        onChange={(e) =>
                          setEditingForm({
                            ...editingForm,
                            points: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-green-400 p-2 focus:border-green-400 outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-arcade text-[10px] text-red-300">NEG PENALTY</label>
                      <input
                        type="number"
                        value={editingForm.negativePoints || 0}
                        onChange={(e) =>
                          setEditingForm({
                            ...editingForm,
                            negativePoints: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-red-400 p-2 focus:border-red-400 outline-none"
                      />
                    </div>
                  </div>

                  {/* Prompt */}
                  <div className="space-y-1">
                    <label className="font-arcade text-[10px] text-magenta-300">
                      QUESTION PROMPT <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={editingForm.prompt}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, prompt: e.target.value })
                      }
                      placeholder="Type question prompt text here..."
                      className="w-full bg-black/70 border border-slate-700 font-sans text-xs text-white p-2.5 leading-relaxed focus:border-magenta-400 outline-none"
                    />
                  </div>

                  {/* Code Snippet */}
                  <div className="space-y-1">
                    <label className="font-arcade text-[10px] text-magenta-300 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Code2 className="w-3.5 h-3.5" /> CODE SNIPPET (OPTIONAL)
                      </span>
                      {editingForm.codeSnippet && (
                        <button
                          type="button"
                          onClick={() => setEditingForm({ ...editingForm, codeSnippet: undefined })}
                          className="text-[9px] text-red-400 hover:underline"
                        >
                          CLEAR SNIPPET
                        </button>
                      )}
                    </label>
                    <textarea
                      rows={3}
                      value={editingForm.codeSnippet || ''}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          codeSnippet: e.target.value || undefined,
                        })
                      }
                      placeholder="e.g. const stream = new ReadableStream({...})"
                      className="w-full bg-black/90 border border-slate-800 font-mono text-xs text-green-400 p-2 focus:border-green-500 outline-none"
                    />
                  </div>

                  {/* 4 Options & Correct Answer Radio */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-arcade text-[10px] text-magenta-300">
                        OPTIONS & CORRECT ANSWER KEY (CLICK BUTTON TO SET CORRECT)
                      </label>
                      <span className="text-[10px] font-arcade text-green-400">
                        CORRECT: OPTION {['A', 'B', 'C', 'D'][editingForm.correctOptionIndex]}
                      </span>
                    </div>

                    {([0, 1, 2, 3] as const).map((optIdx) => {
                      const letter = ['A', 'B', 'C', 'D'][optIdx];
                      const isCorrect = editingForm.correctOptionIndex === optIdx;

                      return (
                        <div key={optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingForm({ ...editingForm, correctOptionIndex: optIdx })
                            }
                            className={`px-3 py-2 font-arcade text-xs border cursor-pointer shrink-0 transition-all ${
                              isCorrect
                                ? 'bg-[#00ff66] text-black border-[#00ff66] font-bold shadow-[0_0_10px_#00ff66]'
                                : 'bg-black/60 text-slate-400 border-slate-700 hover:border-slate-400'
                            }`}
                            title={`Set Option ${letter} as correct answer`}
                          >
                            {isCorrect ? `✓ KEY ${letter}` : `KEY ${letter}`}
                          </button>
                          <input
                            type="text"
                            required
                            value={editingForm.options[optIdx]}
                            onChange={(e) => {
                              const newOpts = [...editingForm.options] as [
                                string,
                                string,
                                string,
                                string
                              ];
                              newOpts[optIdx] = e.target.value;
                              setEditingForm({ ...editingForm, options: newOpts });
                            }}
                            className={`flex-1 bg-black/70 border p-2 font-tech text-xs focus:outline-none ${
                              isCorrect
                                ? 'border-[#00ff66] text-green-300 focus:border-[#00ff66]'
                                : 'border-slate-700 text-white focus:border-magenta-400'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation */}
                  <div className="space-y-1">
                    <label className="font-arcade text-[10px] text-magenta-300">
                      EXPLANATION & PROOF
                    </label>
                    <textarea
                      rows={2}
                      value={editingForm.explanation}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, explanation: e.target.value })
                      }
                      placeholder="Why is the chosen answer correct?"
                      className="w-full bg-black/70 border border-slate-700 font-tech text-xs text-slate-300 p-2 focus:border-magenta-400 outline-none"
                    />
                  </div>

                  {/* Primary Save & Cancel action buttons */}
                  <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQId(null);
                        setEditingForm(null);
                      }}
                      className="px-4 py-2.5 bg-black/60 border border-slate-700 text-slate-300 font-arcade text-xs hover:text-white cursor-pointer"
                    >
                      CANCEL
                    </button>

                    <button
                      type="submit"
                      className="flex-1 py-3 px-4 bg-[#00ff66] hover:bg-green-400 text-black font-arcade text-xs font-bold tracking-wider uppercase transition-all shadow-[0_0_20px_rgba(0,255,102,0.6)] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      SAVE & COMMIT QUESTION (CTRL+S)
                    </button>
                  </div>
                </form>
              </ArcadeCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
