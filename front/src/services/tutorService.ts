import { dispatchBackendEvent } from './apiService';
import { askGeminiTutor, hasGeminiKey, getLastGeminiError } from './geminiService';
import { db } from './mockDatabase';

export interface TutorStudent {
  id: string;
  full_name: string;
  grade_level?: string;
}

export type TutorLang = 'auto' | 'en' | 'ar';
const LANG_KEY = 'eduflow_tutor_lang';

export function getTutorLanguage(): TutorLang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'en' || v === 'ar' || v === 'auto') return v;
  } catch {
    // ignore
  }
  return 'auto';
}

export function setTutorLanguage(lang: TutorLang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

/**
 * One place for the AI tutor, used by the floating chatbot and the student page.
 * 1) Built-in Vercel Serverless `/api/agent-chat` backend (with curriculum context + DB logging),
 * 2) direct Gemini with the conversation history,
 * 3) an honest error message (never a fake welcome that looks like an answer).
 */
export async function askTutor(student: TutorStudent, question: string): Promise<{ text: string; ok: boolean }> {
  // History BEFORE the new question was added by db.sendAiMessage
  const all = db.getAiMessages(student.id);
  const history = all
    .slice(0, -2) // drop the question + placeholder reply just added
    .map((m) => ({ sender: m.sender as 'user' | 'assistant', message: m.message }));
  const lang = getTutorLanguage();

  try {
    const res = await dispatchBackendEvent('ai_tutor_chat', {
      question,
      grade: student.grade_level || 'المرحلة الإعدادية',
      student_name: student.full_name,
      student_id: student.id,
      conversation_id: `student-${student.id}`,
      language: lang,
      history,
    });
    const body = res.data?.data || res.data;
    const reply = body?.reply;
    if (res.success && reply && body?.conversation_id) return { text: String(reply), ok: true };
  } catch (err) {
    console.info('Backend AI agent fallback:', err);
  }

  try {
    const answer = await askGeminiTutor(question, student.grade_level || 'المرحلة الإعدادية', history);
    if (answer) return { text: answer, ok: true };
  } catch (err) {
    console.warn('Gemini tutor error', err);
  }

  const why = !hasGeminiKey()
    ? 'مفتاح Gemini غير مضبوط (VITE_GEMINI_API_KEY).'
    : `تعذر الاتصال بنموذج Gemini (${getLastGeminiError() || 'سبب غير معروف'}).`;
  return { text: `⚠️ المعلم الذكي مش قادر يرد دلوقتي. ${why} جرّب تاني بعد شوية.`, ok: false };
}
