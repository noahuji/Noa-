
import React, { useState } from 'react';
import { 
  X, Cloud, Loader2, AlertCircle, ShieldCheck, 
  ExternalLink, FileText, Search, ChevronRight, CheckCircle2 
} from 'lucide-react';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (file: { name: string; content: string }) => void;
}

const MOCK_STORAGE = [
  { name: 'סיכום למבחן - מבוא לפסיכולוגיה.txt', content: 'פסיכולוגיה היא מדע החוקר את התנהגות האדם ותהליכים מנטליים. נושאי הליבה כוללים למידה, זיכרון, אישיות והתפתחות. פרויד נחשב לאבי הפסיכואנליזה...' },
  { name: 'המהפכה התעשייתית - סיכום מקיף.txt', content: 'המהפכה התעשייתית החלה במאה ה-18 בבריטניה. היא סימנה את המעבר מייצור ידני לייצור מכני במפעלים. המצאת מנוע הקיטור הייתה נקודת המפנה המרכזית...' },
];

const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({ isOpen, onClose, onSelect }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'cloud' | 'samples'>('cloud');

  const handleSimulateSelect = (file: typeof MOCK_STORAGE[0]) => {
    setIsLoading(true);
    setTimeout(() => {
      onSelect(file);
      setIsLoading(false);
      onClose();
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col h-[600px] border border-white/20">
        
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
              <Cloud size={28} />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Source Hub</h3>
              <p className="text-slate-400 text-sm font-bold tracking-widest uppercase">ייבוא מהיר של חומרי למידה</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400">
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-8 pt-4 gap-6 border-b border-slate-50">
          <button 
            onClick={() => setActiveTab('cloud')}
            className={`pb-4 text-sm font-black transition-all relative ${activeTab === 'cloud' ? 'text-blue-600' : 'text-slate-400'}`}
          >
            Google Drive
            {activeTab === 'cloud' && <div className="absolute bottom-0 right-0 left-0 h-1 bg-blue-600 rounded-t-full"></div>}
          </button>
          <button 
            onClick={() => setActiveTab('samples')}
            className={`pb-4 text-sm font-black transition-all relative ${activeTab === 'samples' ? 'text-blue-600' : 'text-slate-400'}`}
          >
            אחסון לדוגמה
            {activeTab === 'samples' && <div className="absolute bottom-0 right-0 left-0 h-1 bg-blue-600 rounded-t-full"></div>}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
          {activeTab === 'cloud' ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
              <div className="mb-6 p-6 bg-amber-50 rounded-[32px] border border-amber-100 text-amber-700">
                <AlertCircle size={40} className="mx-auto mb-4" />
                <h4 className="font-black text-lg mb-2">מגבלת חיבור</h4>
                <p className="text-sm font-medium leading-relaxed">
                  כיוון שהאתר רץ בסביבת פיתוח זמנית, גוגל חוסמת את הגישה הישירה לחשבון שלך מטעמי אבטחה.
                </p>
              </div>
              <div className="space-y-4 w-full">
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">חלופות זמינות</p>
                <button 
                  onClick={() => setActiveTab('samples')}
                  className="w-full py-4 px-6 bg-white border border-slate-200 rounded-2xl font-black text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-between group"
                >
                  <span className="flex items-center gap-3">
                    <FileText size={18} className="text-blue-500" />
                    השתמש בקבצים לדוגמה
                  </span>
                  <ChevronRight size={18} className="group-hover:translate-x-[-4px] transition-transform" />
                </button>
                <p className="text-[11px] text-slate-300 font-medium">מומלץ להשתמש ב-"העלאה מהמחשב" שבפאנל הצדדי כדי להעלות את הקבצים האישיים שלך.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">קבצים זמינים באחסון הווירטואלי</h4>
              {MOCK_STORAGE.map((file, i) => (
                <button
                  key={i}
                  disabled={isLoading}
                  onClick={() => handleSimulateSelect(file)}
                  className="w-full p-5 bg-white border border-slate-100 rounded-3xl hover:border-blue-400 hover:shadow-xl hover:shadow-blue-50 transition-all flex items-center gap-4 group text-right"
                >
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">
                    {isLoading ? <Loader2 className="animate-spin" size={20} /> : <FileText size={20} />}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-black text-slate-800 group-hover:text-blue-700 transition-colors">{file.name}</h5>
                    <p className="text-xs text-slate-400 mt-1 font-medium">טקסט • 12 KB</p>
                  </div>
                  <CheckCircle2 size={20} className="text-slate-100 group-hover:text-blue-500 transition-colors" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-white border-t border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-2 text-slate-300">
             <ShieldCheck size={16} />
             <span className="text-[10px] font-black uppercase tracking-widest">Secured by Gemini AI</span>
           </div>
           <button onClick={onClose} className="text-sm font-black text-slate-400 hover:text-slate-900 transition-colors">סגור</button>
        </div>
      </div>
    </div>
  );
};

export default GoogleDriveModal;
