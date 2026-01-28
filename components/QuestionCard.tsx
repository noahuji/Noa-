
import React, { useState, useEffect, useMemo } from 'react';
import { Question, QuestionType, ConceptPair } from '../types';
import { 
  CheckCircle2, XCircle, Sparkles, Loader2, ChevronDown, 
  Check, ArrowLeftRight, ThumbsUp, ThumbsDown, HelpCircle, GitMerge 
} from 'lucide-react';
import { evaluateOpenAnswer } from '../services/geminiService';

interface QuestionCardProps {
  question: Question;
  index: number;
  answer: string;
  setAnswer: (val: string) => void;
  isSubmitted: boolean;
}

const QuestionCard: React.FC<QuestionCardProps> = ({ 
  question, 
  index, 
  answer, 
  setAnswer, 
  isSubmitted 
}) => {
  const [evaluation, setEvaluation] = useState<{score: number, feedback: string} | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  
  // States for Matching
  const [selectedConcept, setSelectedConcept] = useState<string | null>(null);
  const [matchingPairs, setMatchingPairs] = useState<Record<string, string>>({}); // conceptId -> definitionId

  // Shuffle definitions for matching
  const shuffledDefinitions = useMemo(() => {
    if (!question.pairs) return [];
    return [...question.pairs].sort(() => Math.random() - 0.5);
  }, [question.pairs]);

  useEffect(() => {
    if (isSubmitted && answer && question.type === QuestionType.SHORT_EXPLANATION) {
      const runEval = async () => {
        setIsEvaluating(true);
        try {
          const result = await evaluateOpenAnswer(question.question, question.correctAnswer, answer);
          setEvaluation(result);
        } catch (e) { console.error(e); } finally { setIsEvaluating(false); }
      };
      runEval();
    }
  }, [isSubmitted]);

  const handleMatch = (defId: string) => {
    if (!selectedConcept || isSubmitted) return;
    const newPairs = { ...matchingPairs, [selectedConcept]: defId };
    setMatchingPairs(newPairs);
    setAnswer(JSON.stringify(newPairs));
    setSelectedConcept(null);
  };

  const getStatusColor = () => {
    if (question.type === QuestionType.TRUE_FALSE) return 'bg-yellow-400';
    if (question.type === QuestionType.CONCEPT_MATCHING) return 'bg-pink-500';
    if (question.type === QuestionType.MULTIPLE_CHOICE) return 'bg-indigo-500';
    return 'bg-orange-500';
  };

  const renderContent = () => {
    switch (question.type) {
      case QuestionType.TRUE_FALSE:
        return (
          <div className="grid grid-cols-2 gap-6">
            {['נכון', 'לא נכון'].map((opt) => (
              <button
                key={opt}
                disabled={isSubmitted}
                onClick={() => setAnswer(opt)}
                className={`p-10 rounded-[35px] border-4 transition-all flex flex-col items-center gap-4 ${
                  answer === opt 
                    ? (opt === 'נכון' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-rose-50 border-rose-500 text-rose-700')
                    : 'bg-white border-slate-100 hover:border-slate-200 text-slate-400'
                }`}
              >
                {opt === 'נכון' ? <ThumbsUp size={48} /> : <ThumbsDown size={48} />}
                <span className="text-2xl font-black">{opt}</span>
              </button>
            ))}
          </div>
        );

      case QuestionType.CONCEPT_MATCHING:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-slate-400 mb-4 bg-slate-50 p-3 rounded-2xl justify-center">
              <ArrowLeftRight size={16} />
              <span className="text-xs font-bold">לחצי על מושג ואז על ההגדרה המתאימה לו</span>
            </div>
            <div className="grid grid-cols-2 gap-8">
              {/* Concepts Column */}
              <div className="space-y-3">
                {question.pairs?.map((p) => (
                  <button
                    key={p.id}
                    disabled={isSubmitted}
                    onClick={() => setSelectedConcept(p.id)}
                    className={`w-full p-4 rounded-2xl text-right font-bold border-2 transition-all ${
                      selectedConcept === p.id ? 'border-pink-500 bg-pink-50 ring-2 ring-pink-200' : 
                      matchingPairs[p.id] ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-100 bg-white'
                    }`}
                  >
                    {p.concept}
                    {matchingPairs[p.id] && <Check size={14} className="inline mr-2" />}
                  </button>
                ))}
              </div>
              {/* Definitions Column */}
              <div className="space-y-3">
                {shuffledDefinitions.map((p) => {
                  const isPaired = Object.values(matchingPairs).includes(p.id);
                  return (
                    <button
                      key={p.id}
                      disabled={isSubmitted || !selectedConcept}
                      onClick={() => handleMatch(p.id)}
                      className={`w-full p-4 rounded-2xl text-right text-xs font-medium border-2 transition-all min-h-[60px] ${
                        isPaired ? 'border-emerald-200 bg-emerald-50 opacity-50' : 
                        selectedConcept ? 'border-indigo-200 bg-indigo-50 hover:border-indigo-400' : 'border-slate-100 bg-white'
                      }`}
                    >
                      {p.definition}
                    </button>
                  );
                })}
              </div>
            </div>
            {isSubmitted && (
              <div className="p-4 bg-slate-900 rounded-2xl text-white text-xs font-bold">
                <p className="mb-2 text-pink-400">התשובות הנכונות:</p>
                {question.pairs?.map(p => (
                  <div key={p.id} className="mb-1 opacity-80">• {p.concept} = {p.definition}</div>
                ))}
              </div>
            )}
          </div>
        );

      case QuestionType.MULTIPLE_CHOICE:
        return (
          <div className="grid grid-cols-1 gap-3">
            {question.options?.map((option, i) => (
              <button
                key={i}
                disabled={isSubmitted}
                onClick={() => setAnswer(option)}
                className={`w-full p-5 rounded-2xl text-right font-bold transition-all border-2 flex items-center justify-between ${
                  answer === option && !isSubmitted ? 'border-indigo-600 bg-indigo-50' : 
                  isSubmitted && option === question.correctAnswer ? 'border-emerald-500 bg-emerald-50 text-emerald-900' :
                  isSubmitted && answer === option && option !== question.correctAnswer ? 'border-rose-300 bg-rose-50' :
                  'border-slate-100 bg-white'
                }`}
              >
                <span>{option}</span>
                {isSubmitted && option === question.correctAnswer && <CheckCircle2 size={20} className="text-emerald-500" />}
              </button>
            ))}
          </div>
        );

      default:
        return (
          <textarea
            disabled={isSubmitted}
            value={answer || ''}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full p-6 rounded-2xl border-2 min-h-[150px] text-right"
            placeholder="כתבי כאן..."
          />
        );
    }
  };

  return (
    <div className={`relative p-8 rounded-[45px] transition-all duration-500 bg-white border-2 shadow-xl ${isSubmitted ? 'border-slate-100' : 'hover:border-indigo-100 border-white'}`}>
      <div className="flex justify-between items-center mb-8">
        <span className={`px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-white ${getStatusColor()}`}>
          {question.type === QuestionType.CONCEPT_MATCHING ? 'מעבדת מושגים' : 
           question.type === QuestionType.TRUE_FALSE ? 'נכון או לא נכון?' : 'שאלה אמריקאית'}
        </span>
        {isSubmitted && (
          <div className="flex items-center gap-2 font-black text-sm text-indigo-600">
            <Sparkles size={18} /> {question.points} נקודות
          </div>
        )}
      </div>

      <h3 className="text-2xl font-black text-slate-800 mb-10 leading-tight text-right">{question.question}</h3>

      <div className="mb-8">{renderContent()}</div>

      {isSubmitted && (
        <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-top-4">
          <div className="bg-slate-50 rounded-[30px] overflow-hidden">
            <button 
              onClick={() => setShowExplanation(!showExplanation)}
              className="w-full px-8 py-4 flex justify-between items-center text-sm font-black text-slate-600"
            >
              <div className="flex items-center gap-2"><GitMerge size={18} className="text-indigo-500" /> איך הגענו למסקנה הזו?</div>
              <ChevronDown className={`transition-transform ${showExplanation ? 'rotate-180' : ''}`} size={16} />
            </button>
            {showExplanation && (
              <div className="px-8 pb-6 text-right text-slate-500 text-sm leading-relaxed border-t border-slate-100 pt-4">
                <div className="mb-4 flex items-center gap-2 text-indigo-600 font-black text-xs uppercase tracking-tighter">
                   <Sparkles size={12} /> נתיב לוגי מהמצגת
                </div>
                {question.explanation}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionCard;
