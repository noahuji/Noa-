
import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import QuestionCard from './components/QuestionCard';
import SourcePickerModal from './components/SourcePickerModal';
import { Material, Exam, QuestionType, MaterialCategory } from './types';
import { generateExamFromContent } from './services/geminiService';
import { 
  Plus, Trash2, FileText, Loader2, Trophy, 
  Brain, Upload, CheckCircle2, AlertCircle, Layers, Star, Save, Download, Microscope, Book, Presentation, ChevronLeft, ClipboardList, Zap,
  Check, Tag, Sparkles, AlertTriangle, Coffee
} from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('materials');
  const [materials, setMaterials] = useState<Material[]>([]);
  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isExamSubmitted, setIsExamSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  
  const progressIntervalRef = useRef<any>(null);

  const loadingMessages = [
    "סורק את הדפים...",
    "מזהה מושגי מפתח בסוציולוגיה...",
    "בונה שאלות מאתגרות...",
    "מנסח הסברים אקדמיים...",
    "עושה הגהה אחרונה..."
  ];

  useEffect(() => {
    let messageInterval: any;
    if (isLoading) {
      setLoadingStep(0);
      messageInterval = setInterval(() => {
        setLoadingStep(prev => (prev + 1) % loadingMessages.length);
      }, 3000);
    }
    return () => clearInterval(messageInterval);
  }, [isLoading]);

  useEffect(() => {
    const saved = localStorage.getItem('pol_soc_vault_v4');
    if (saved) setMaterials(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('pol_soc_vault_v4', JSON.stringify(materials));
  }, [materials]);

  const handleAddMaterial = (name: string, content: string, category: MaterialCategory, lessonNumber?: number) => {
    const newMaterial: Material = { 
      id: crypto.randomUUID(), 
      name, 
      content, 
      category, 
      lessonNumber,
      type: 'text', 
      createdAt: Date.now() 
    };
    setMaterials(prev => [newMaterial, ...prev]);
    setSelectedMaterial(newMaterial);
    setActiveTab('materials');
  };

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleDeleteMaterial = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('בטוחה שאת רוצה למחוק את החומר הזה?')) {
      setMaterials(prev => prev.filter(m => m.id !== id));
      const nextSelected = new Set(selectedIds);
      nextSelected.delete(id);
      setSelectedIds(nextSelected);
      if (selectedMaterial?.id === id) setSelectedMaterial(null);
    }
  };

  const startProgressAnimation = () => {
    setProgress(0);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    
    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 98) return prev;
        // Slow down progress as it reaches the end to simulate realistic processing
        const increment = prev < 50 ? 2 : prev < 80 ? 0.8 : 0.2;
        return Math.min(98, prev + increment);
      });
    }, 150);
  };

  const handleGenerateExam = async () => {
    const targetMaterials = materials.filter(m => selectedIds.has(m.id));
    if (targetMaterials.length === 0) return;
    
    setIsLoading(true);
    setErrorMsg(null);
    startProgressAnimation();

    try {
      const hasConceptList = targetMaterials.some(m => m.category === 'concept_list');
      const combinedContent = targetMaterials.map(m => m.content).join("\n\n");

      const questions = await generateExamFromContent(combinedContent, "תרגול סוציולוגיה פוליטית", hasConceptList);
      
      setProgress(100);
      setTimeout(() => {
        setCurrentExam({ id: crypto.randomUUID(), title: "בואי נתרגל!", questions, createdAt: Date.now() });
        setUserAnswers({});
        setIsExamSubmitted(false);
        setActiveTab('exam');
        setIsLoading(false);
      }, 500);
    } catch (error: any) {
      clearInterval(progressIntervalRef.current);
      setErrorMsg(error.message || "שגיאה. נסי שוב עם פחות חומר.");
      setIsLoading(false);
    } finally {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    }
  };

  const articleCritiques = materials.filter(m => m.category === 'article_critique');
  const lessonSummaries = materials.filter(m => m.category === 'lesson_summary').sort((a, b) => (a.lessonNumber || 0) - (b.lessonNumber || 0));
  const lessonPresentations = materials.filter(m => m.category === 'lesson_presentation').sort((a, b) => (a.lessonNumber || 0) - (b.lessonNumber || 0));
  const conceptLists = materials.filter(m => m.category === 'concept_list');

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-900" dir="rtl">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isCreatorMode={true} onToggleMode={() => {}} />

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-[420px] border-l border-slate-200 bg-white flex flex-col z-20 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white">
            <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">הספרייה שלי</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-right">בחרי חומרים לתרגול</p>
            </div>
            <button onClick={() => setIsPickerOpen(true)} className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg hover:rotate-90 transition-all duration-500"><Plus size={24} /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-10 text-right">
            {/* List components (Concept, Articles, Lessons) */}
            {conceptLists.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4 px-2">
                  <Tag size={18} className="text-emerald-600" />
                  <h3 className="font-black text-sm text-slate-800">רשימות מושגים</h3>
                </div>
                <div className="space-y-2">
                  {conceptLists.map(m => (
                    <div key={m.id} className={`group flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${selectedIds.has(m.id) ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-100 hover:border-slate-200'}`}>
                      <input type="checkbox" checked={selectedIds.has(m.id)} onChange={() => toggleSelection(m.id)} className="w-5 h-5 rounded-lg border-2 border-slate-200 text-emerald-600" />
                      <div className="flex-1 min-w-0 text-right" onClick={() => setSelectedMaterial(m)}>
                        <span className="text-xs font-black text-slate-700 truncate block">{m.name}</span>
                      </div>
                      <button onClick={(e) => handleDeleteMaterial(m.id, e)} className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-rose-500 transition-all"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {articleCritiques.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4 px-2">
                  <Book size={18} className="text-purple-600" />
                  <h3 className="font-black text-sm text-slate-800">סיכומי מאמרים</h3>
                </div>
                <div className="space-y-2">
                  {articleCritiques.map(m => (
                    <div key={m.id} className={`group flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${selectedIds.has(m.id) ? 'bg-purple-50 border-purple-200' : 'bg-white border-slate-100 hover:border-slate-200'}`}>
                      <input type="checkbox" checked={selectedIds.has(m.id)} onChange={() => toggleSelection(m.id)} className="w-5 h-5 rounded-lg border-2 border-slate-200 text-purple-600" />
                      <div className="flex-1 min-w-0 text-right" onClick={() => setSelectedMaterial(m)}>
                        <span className="text-xs font-black text-slate-700 truncate block">{m.name}</span>
                      </div>
                      <button onClick={(e) => handleDeleteMaterial(m.id, e)} className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-rose-500 transition-all"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(lessonPresentations.length > 0 || lessonSummaries.length > 0) && (
              <div>
                <div className="flex items-center gap-2 mb-4 px-2">
                  <Presentation size={18} className="text-blue-600" />
                  <h3 className="font-black text-sm text-slate-800">חומרי שיעורים</h3>
                </div>
                <div className="space-y-2">
                  {[...lessonPresentations, ...lessonSummaries].map(m => (
                    <div key={m.id} className={`group flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${selectedIds.has(m.id) ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-100 hover:border-slate-200'}`}>
                      <input type="checkbox" checked={selectedIds.has(m.id)} onChange={() => toggleSelection(m.id)} className="w-5 h-5 rounded-lg border-2 border-slate-200 text-blue-600" />
                      <div className="flex-1 min-w-0 text-right" onClick={() => setSelectedMaterial(m)}>
                        <span className="text-xs font-black text-slate-700 truncate block">שיעור {m.lessonNumber}: {m.name}</span>
                      </div>
                      <button onClick={(e) => handleDeleteMaterial(m.id, e)} className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-rose-500 transition-all"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {materials.length === 0 && (
              <div className="text-center py-20 opacity-30">
                <Layers size={40} className="mx-auto mb-4" />
                <p className="text-sm font-black uppercase">הספרייה ריקה</p>
              </div>
            )}
          </div>
          
          <div className="p-8 bg-slate-50 border-t border-slate-100">
             <button 
               disabled={selectedIds.size === 0 || isLoading}
               onClick={handleGenerateExam}
               className={`w-full py-5 rounded-2xl font-black text-lg shadow-xl flex items-center justify-center gap-3 transition-all ${selectedIds.size > 0 ? 'bg-indigo-600 text-white hover:bg-indigo-500' : 'bg-slate-200 text-slate-400'}`}
             >
               {isLoading ? <Loader2 className="animate-spin" size={22} /> : <Zap size={22} />} 
               {isLoading ? 'מייצר במקסימום מהירות...' : 'בואי נתרגל!'}
             </button>
             {errorMsg && (
               <div className="mt-4 p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 text-rose-600 text-xs font-bold">
                 <AlertTriangle size={14} className="shrink-0" />
                 <span>{errorMsg}</span>
               </div>
             )}
          </div>
        </aside>

        <main className="flex-1 flex flex-col bg-white relative overflow-hidden">
          <SourcePickerModal isOpen={isPickerOpen} onClose={() => setIsPickerOpen(false)} onSelect={handleAddMaterial} />

          {isLoading && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-3xl z-[60] flex flex-col items-center justify-center animate-in fade-in">
              <div className="relative mb-8">
                <div className="w-40 h-40 border-[12px] border-slate-100 border-t-indigo-600 rounded-full animate-spin"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                   <Zap size={32} className="text-indigo-600 animate-pulse mb-1" />
                   <span className="text-xs font-black text-slate-900">{Math.round(progress)}%</span>
                </div>
              </div>

              {/* Progress Bar UI */}
              <div className="w-full max-w-md px-10">
                <div className="h-5 bg-slate-100 rounded-full overflow-hidden border border-slate-200 shadow-inner relative">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-700 transition-all duration-300 ease-out shadow-lg"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
                  </div>
                </div>
                <div className="flex justify-between mt-3 px-1 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <span>התחלה</span>
                  <span>סיום יצירה</span>
                </div>
              </div>

              <h2 className="text-3xl font-black text-slate-900 mt-10 mb-4 h-10">{loadingMessages[loadingStep]}</h2>
              <div className="flex items-center gap-3 text-slate-400 font-bold bg-white shadow-sm border border-slate-100 px-6 py-3 rounded-2xl">
                <Coffee size={18} className="text-amber-500" />
                <span className="text-sm">זמן הכנה מוערך: ~10 שניות</span>
              </div>
            </div>
          )}

          {activeTab === 'exam' && currentExam ? (
            <div className="flex-1 overflow-y-auto p-12 bg-slate-50/50 custom-scrollbar">
              <div className="max-w-3xl mx-auto space-y-10 pb-20">
                <div className="text-center mb-12">
                  <h1 className="text-4xl font-black text-slate-900 mb-2">{currentExam.title}</h1>
                  <p className="text-indigo-500 font-black tracking-widest uppercase text-sm">תרגול מותאם אישית ✨</p>
                </div>

                {currentExam.questions.map((q, idx) => (
                  <QuestionCard 
                    key={q.id} 
                    question={q} 
                    index={idx} 
                    answer={userAnswers[q.id] || ''} 
                    setAnswer={(val) => setUserAnswers({...userAnswers, [q.id]: val})} 
                    isSubmitted={isExamSubmitted} 
                  />
                ))}

                {!isExamSubmitted ? (
                  <button 
                    onClick={() => { setIsExamSubmitted(true); window.scrollTo({top: 0, behavior: 'smooth'}); }}
                    className="w-full py-6 bg-slate-900 text-white rounded-[30px] font-black text-xl hover:bg-indigo-600 transition-all shadow-2xl flex items-center justify-center gap-3"
                  >
                    סיימתי, בואי נבדוק <Check size={28} />
                  </button>
                ) : (
                  <button 
                    onClick={handleGenerateExam}
                    className="w-full py-6 bg-white border-2 border-indigo-600 text-indigo-600 rounded-[30px] font-black text-xl hover:bg-indigo-50 shadow-md"
                  >
                    עוד סיבוב? (שאלות חדשות)
                  </button>
                )}
              </div>
            </div>
          ) : selectedMaterial ? (
            <div className="flex-1 overflow-y-auto p-12 bg-white text-right">
              <div className="max-w-4xl mx-auto text-right">
                 <div className="flex items-center justify-between mb-8">
                   <h2 className="text-4xl font-black text-slate-900">{selectedMaterial.name}</h2>
                   <span className="px-4 py-1.5 bg-slate-100 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-500">
                     {selectedMaterial.category.replace('_', ' ')}
                   </span>
                 </div>
                 <div className="prose prose-slate max-w-none text-xl leading-relaxed text-slate-700 whitespace-pre-wrap border-t border-slate-100 pt-8">
                  {selectedMaterial.content}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
               <div className="w-24 h-24 bg-indigo-600 rounded-[32px] flex items-center justify-center mb-8 shadow-2xl">
                 <Zap className="text-white" size={48} fill="currentColor" />
               </div>
               <h1 className="text-4xl font-black text-slate-900 mb-4">מוכנה לסגור את המבחן?</h1>
               <p className="text-slate-400 text-lg max-w-sm mb-10 font-bold">בחרי חומרים מהספרייה בצד ימין ולחצי על "בואי נתרגל" כדי להתחיל.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
