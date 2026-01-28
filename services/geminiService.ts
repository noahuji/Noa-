
import { GoogleGenAI, Type } from "@google/genai";
import { QuestionType } from "../types";

const questionSchema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, enum: Object.values(QuestionType) },
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          pairs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                concept: { type: Type.STRING },
                definition: { type: Type.STRING }
              }
            }
          },
          correctAnswer: { type: Type.STRING },
          explanation: { type: Type.STRING },
          points: { type: Type.NUMBER }
        },
        required: ["id", "type", "question", "correctAnswer", "explanation", "points"]
      }
    }
  },
  required: ["questions"]
};

const cleanJsonResponse = (text: string) => {
  let cleaned = text.trim();
  if (cleaned.includes("```")) {
    cleaned = cleaned.replace(/```json|```/g, "").trim();
  }
  return cleaned;
};

// Faster truncation logic: Focus on density rather than just length
const optimizeContentForSpeed = (text: string): string => {
  const MAX_CHARS = 100000; // 100k is the sweet spot for sub-10s response
  if (text.length <= MAX_CHARS) return text;
  
  // Take more from the start and end where key concepts usually live
  const head = text.substring(0, MAX_CHARS * 0.6);
  const tail = text.substring(text.length - (MAX_CHARS * 0.4));
  return `${head}\n\n[...CONSOLIDATED...]\n\n${tail}`;
};

export const generateExamFromContent = async (content: string, title: string, hasConceptList: boolean = false) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const optimized = optimizeContentForSpeed(content);

  const prompt = `FAST MODE: Create a 8-question Hebrew exam on Political Sociology.
Source:
${optimized}

Rules:
1. Focus on core concepts/theories.
${hasConceptList ? "2. Use the 'CONCEPT LIST' as the primary source." : ""}
3. Output ONLY the JSON. No preamble.
4. Language: Hebrew.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: questionSchema as any,
        temperature: 0.2,
        thinkingConfig: { thinkingBudget: 0 } // STRICT NO THINKING
      },
    });

    const text = response.text;
    if (!text) throw new Error("Empty");
    return JSON.parse(cleanJsonResponse(text)).questions || [];
  } catch (error: any) {
    console.error("Fast Generate Error:", error);
    throw new Error("השרת עמוס מדי כרגע. נסי לבחור קצת פחות חומר או לנסות שוב בעוד רגע.");
  }
};

export const evaluateOpenAnswer = async (question: string, modelAnswer: string, userAnswer: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Grade: Q:${question} A:${userAnswer}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: { score: { type: Type.NUMBER }, feedback: { type: Type.STRING } },
          required: ["score", "feedback"]
        } as any,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return JSON.parse(cleanJsonResponse(response.text || "{}"));
  } catch (err) {
    return { score: 0, feedback: "שגיאה בבדיקה." };
  }
};
