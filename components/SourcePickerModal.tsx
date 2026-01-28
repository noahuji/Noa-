
import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, FileText, Sparkles, Check, Plus, Loader2, Trash2, StopCircle, AlertCircle, Book, Presentation, ClipboardList, Info, Tag, RefreshCw } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { MaterialCategory } from '../types';
import JSZip from 'jszip';

interface ExtractedItem {
  id: string;
  name: string;
  content: string;
  category: MaterialCategory;
  lessonNumber?: number;
}

interface ProcessingFile {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'processing' | 'done' | 'error';
  errorMessage?: string;
  isRateLimit?: boolean;
  category: MaterialCategory;
  lessonNumber?: number;
}

interface SourcePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (name: string, content: string, category: MaterialCategory, lessonNumber?: number) => void;
}

const SourcePickerModal: React.FC<SourcePickerModalProps> = ({ isOpen, onClose, onSelect }) => {
  const [processingQueue, setProcessingQueue] = useState<ProcessingFile[]>([]);
  const [extractedItems, setExtractedItems] = useState<ExtractedItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setProcessingQueue([]);
      setExtractedItems([]);
    }
  }, [isOpen]);

  const updateFileStatus = (id: string, updates: Partial<ProcessingFile>) => {
    setProcessingQueue(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const extractTextFromDocx = async (file: File): Promise<string> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      const docXml = await zip.file("word/document.xml")?.async("string");
      
      if (!docXml) throw new Error("קובץ ה-DOCX אינו תקין או ריק");

      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(docXml, "text/xml");
      
      const textNodes = xmlDoc.getElementsByTagNameNS("http://schemas.openxmlformats.org/wordprocessingml/2006/main", "t");
      
      let fullText = "";
      for (let i = 0; i < textNodes.length; i++) {
        fullText += textNodes[i].textContent + " ";
      }
      
      if (fullText.trim().length === 0) {
        const fallbackNodes = xmlDoc.getElementsByTagName("w:t");
        for (let i = 0; i < fallbackNodes.length; i++) {
          fullText += fallbackNodes[i].textContent + " ";
        }
      }
      
      return fullText.trim();
    } catch (err) {
      console.error("Docx extraction error:", err);
      throw new Error("נכשל בחילוץ טקסט מקובץ ה-Word. ודאי שהקובץ אינו פגום.");
    }
  };

  const extractDeepAnalysisFromPdf = async (file: File): Promise<string> => {
    const reader = new FileReader();
    const base64Promise = new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const base64Data = await base64Promise;
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType: 'application/pdf' } },
            { text: `Analyze this document/presentation in Hebrew. Extract text slide by slide, describe key visuals, and summarize main concepts for political sociology.` }
          ]
        },
        config: {
          thinkingConfig: { thinkingBudget: 0 }
        }
      });
      return response.text || "";
    } catch (err: any) {
      console.error("PDF analysis error:", err);
      // Specific check for Rate Limit (429)
      if (err.message?.includes('429') || err.status === 429) {
        throw new Error("RATE_LIMIT");
      }
      throw new Error(err.message || "נכשל בניתוח ה-PDF.");
    }
  };

  const processFile = async (item: ProcessingFile) => {
    updateFileStatus(item.id, { status: 'processing', progress: 10, errorMessage: undefined, isRateLimit: false });
    try {
      let text = "";
      const fileName = item.file.name.toLowerCase();
      
      if (fileName.endsWith('.pdf')) {
        text = await extractDeepAnalysisFromPdf(item.file);
      } else if (fileName.endsWith('.docx')) {
        text = await extractTextFromDocx(item.file);
      } else {
        text = await item.file.text();
      }

      if (!text || text.trim().length === 0) {
        throw new Error("הקובץ נראה ריק או שלא ניתן לחלץ ממנו טקסט");
      }

      updateFileStatus(item.id, { status: 'done', progress: 100 });
      setExtractedItems(prev => [...prev, { id: item.id, name: item.file.name, content: text, category: item.category, lessonNumber: item.lessonNumber }]);
    } catch (err: any) {
      if (err.message === "RATE_LIMIT") {
        updateFileStatus(item.id, { 
          status: 'error', 
          isRateLimit: true,
          errorMessage: "מכסת הניתוח הסתיימה. אנא המתינו 60 שניות ונסו שוב." 
        });
      } else {
        updateFileStatus(item.id, { 
          status: 'error', 
          errorMessage: err.message || "שגיאה בעיבוד הקובץ" 
        });
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    const newFiles: ProcessingFile[] = (Array.from(files) as File[]).map(file => ({
      id: crypto.randomUUID(),
      file,
      progress: 0,
      status: 'pending' as const,
      category: 'lesson_presentation' as MaterialCategory 
    }));

    setProcessingQueue(prev => [...prev, ...newFiles]);
  };

  const handleFinalSelect = () => {
    extractedItems.forEach(item => onSelect(item.name, item.content, item.category, item.lessonNumber));
    onClose();
  };

  const removeFromQueue = (id: string) => {
    setProcessingQueue(prev => prev.filter(f => f.id !== id));
    setExtractedItems(prev => prev.filter(f => f.id !== id));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-xl animate-in fade-in">
      <div className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col h-[750px] border border-white/20">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-4 text-right">
            <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg"><Plus size={24} /></div>
            <div>
              <h3 className="text-xl font-black text-slate-800">הוספת חומרי למידה</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">סוציולוגיה פוליטית • ניתוח עמוק</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-50 rounded-full transition-all"><X size={24} /></button>
        </div>

        <div className="flex-1 p-8 overflow-y-auto bg-slate-50/30 custom-scrollbar">
          <div className="mb-6 bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex items-start gap-3 text-right">
            <Sparkles className="text-indigo-600 shrink-0 mt-0.5 ml-2" size={18} />
            <p className="text-xs font-bold text-indigo-800 leading-relaxed">
              העלו קבצים והמערכת תנתח אותם אוטומטית. אם מופיעה שגיאת מכסה (Quota), זה נובע מעומס על השרת - פשוט המתינו דקה ונסו שוב.
            </p>
          </div>

          {processingQueue.length === 0 ? (
            <div onClick={() => fileInputRef.current?.click()} className="h-full border-2 border-dashed border-slate-200 rounded-[32px] flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-all group">
              <Upload size={32} className="text-indigo-600 mb-6" />
              <h4 className="text-xl font-black text-slate-800">לחצי לבחירת קבצים</h4>
              <p className="text-slate-400 text-xs font-bold mt-2">PDF, DOCX, TXT</p>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" multiple accept=".pdf,.docx,.txt" />
            </div>
          ) : (
            <div className="space-y-6">
              {processingQueue.map((item) => (
                <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-right relative">
                  <button 
                    onClick={() => removeFromQueue(item.id)}
                    className="absolute top-4 left-4 p-1 text-slate-300 hover:text-rose-500 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                  
                  <div className="mb-4 min-w-0 pr-6">
                    <span className="font-bold text-sm text-slate-700 truncate block mb-4">{item.file.name}</span>
                    <div className="grid grid-cols-1 gap-2">
                      <button 
                        onClick={() => updateFileStatus(item.id, { category: 'concept_list' })}
                        className={`px-4 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-2 justify-end ${item.category === 'concept_list' ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}
                      >
                        <Tag size={14} /> רשימת מושגים (למיקוד)
                      </button>
                      <button 
                        onClick={() => updateFileStatus(item.id, { category: 'lesson_presentation' })}
                        className={`px-4 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-2 justify-end ${item.category === 'lesson_presentation' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}
                      >
                        <Presentation size={14} /> מצגת שיעור
                      </button>
                      <button 
                        onClick={() => updateFileStatus(item.id, { category: 'article_critique' })}
                        className={`px-4 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-2 justify-end ${item.category === 'article_critique' ? 'bg-purple-600 text-white border-purple-600 shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}
                      >
                        < Book size={14} /> סיכום מאמר וביקורת
                      </button>
                      <button 
                        onClick={() => updateFileStatus(item.id, { category: 'lesson_summary' })}
                        className={`px-4 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-2 justify-end ${item.category === 'lesson_summary' ? 'bg-orange-600 text-white border-orange-600 shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}
                      >
                        <ClipboardList size={14} /> סיכום שיעור
                      </button>
                    </div>
                  </div>
                  
                  {(item.category === 'lesson_summary' || item.category === 'lesson_presentation') && (
                    <div className="flex items-center gap-3 mt-4 p-3 bg-slate-50 rounded-xl justify-end">
                      <input 
                        type="number" 
                        min="1"
                        placeholder="#"
                        onChange={(e) => updateFileStatus(item.id, { lessonNumber: parseInt(e.target.value) })}
                        className="w-20 p-2 bg-white border border-slate-200 rounded-lg text-center font-black text-sm outline-none focus:border-indigo-500"
                      />
                      <label className="text-[11px] font-black text-slate-500">שיעור מס'</label>
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    {item.status === 'pending' && (
                      <button onClick={() => processFile(item)} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-black text-sm hover:bg-indigo-700 shadow-lg">נתחי והוציאי מסקנות</button>
                    )}
                    {item.status === 'processing' && (
                      <div className="flex-1 flex flex-col gap-2">
                         <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                           <div className="h-full bg-indigo-600 animate-pulse" style={{ width: '60%' }} />
                         </div>
                         <p className="text-[10px] font-black text-indigo-500 animate-bounce">מנתח במהירות שיא...</p>
                      </div>
                    )}
                    {item.status === 'done' && (
                      <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm w-full justify-center py-2 bg-emerald-50 rounded-xl"><Check size={16} /> הניתוח הושלם</div>
                    )}
                    {item.status === 'error' && (
                      <div className={`flex flex-col items-center gap-2 font-bold text-sm w-full justify-center py-3 rounded-xl ${item.isRateLimit ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600'}`}>
                        <div className="flex items-center gap-2">
                          <AlertCircle size={16} />
                          <span className="text-xs">{item.errorMessage}</span>
                        </div>
                        <button 
                          onClick={() => processFile(item)} 
                          className="flex items-center gap-2 mt-2 px-4 py-1.5 bg-white border border-current rounded-full text-[10px] uppercase tracking-wider hover:bg-slate-50 transition-all shadow-sm"
                        >
                          <RefreshCw size={12} /> נסה שוב
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center gap-2 text-slate-400 font-bold text-sm hover:border-indigo-200 hover:text-indigo-400 transition-all"
              >
                <Plus size={18} /> הוספת קובץ נוסף
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" multiple accept=".pdf,.docx,.txt" />
            </div>
          )}
        </div>

        <div className="p-8 border-t border-slate-50 bg-white">
          <button 
            disabled={processingQueue.some(f => f.status === 'processing' || f.status === 'pending') || extractedItems.length === 0}
            onClick={handleFinalSelect} 
            className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black shadow-xl hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400"
          >
            סיימתי, הוסף לספרייה ({extractedItems.length})
          </button>
        </div>
      </div>
    </div>
  );
};

export default SourcePickerModal;
