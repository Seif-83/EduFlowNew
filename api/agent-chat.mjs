import crypto from 'crypto';
import { setCors, sendJson, parseBody, supabaseRest, callGeminiApi, isUuid } from './_lib/supabase.mjs';

const PERSONA_PROMPTS = {
  student: (grade) =>
    `أنت "المعلم الذكي" في منصة EduFlow التعليمية. تتحدث بلطف وتشجيع مع طالب في ${grade}. أجب عن سؤال الطالب مباشرة وبوضوح في 3-6 أسطر مع مثال عملي من المنهج، وباللغة العربية المبسطة (أو الإنجليزية إذا سأل بها).`,
  teacher: () =>
    'أنت مساعد أكاديمي للمعلمين في منصة EduFlow. ساعد المعلم في تحضير الدروس، صياغة الأسئلة، وتحليل أداء الطلاب باحترافية وإيجاز.',
  parent: () =>
    'أنت مستشار متابعة لولي الأمر في منصة EduFlow. قدّم نصائح تربوية واضحة ومختصرة لمتابعة مستوى الطالب وتحفيزه.',
  assistant: () =>
    'أنت مساعد إداري ذكي في منصة EduFlow. ساعد المنسق الأكاديمي في تنظيم الحضور والتواصل مع الطلاب وأولياء الأمور.',
  admin: () =>
    'أنت مساعد إدارة المنظومة في منصة EduFlow. قدّم ملخصات وإرشادات تشغيلية دقيقة لمدير المنصة.',
};

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    setCors(res);
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, error: 'Method not allowed' });
  }

  try {
    const p = await parseBody(req);
    const role = String(p.role || 'student');
    const message = String(p.message || p.question || '').trim();
    if (!message) {
      return sendJson(res, 400, { success: false, error: 'message is required' });
    }

    const grade = p.grade || 'المرحلة الإعدادية';
    const conversationId = isUuid(p.conversation_id) ? p.conversation_id : crypto.randomUUID();

    // Load optional curriculum context from Supabase course_materials
    let contextBlock = '';
    try {
      const matRes = await supabaseRest('/course_materials?select=title,description,grade_level&limit=8');
      if (matRes.ok && Array.isArray(matRes.data) && matRes.data.length > 0) {
        const relevant = matRes.data
          .filter((m) => !grade || !m.grade_level || m.grade_level === grade)
          .slice(0, 5);
        if (relevant.length > 0) {
          contextBlock =
            '\n\nمحتوى المنهج المتاح للطالب:\n' +
            relevant.map((m) => `- ${m.title}${m.description ? ': ' + m.description : ''}`).join('\n');
        }
      }
    } catch {
      // optional context
    }

    const systemPrompt = (PERSONA_PROMPTS[role] || PERSONA_PROMPTS.student)(grade) + contextBlock;
    const history = Array.isArray(p.history) ? p.history : [];
    const contents = [
      ...history.slice(-8).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: String(m.message || '') }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const ai = await callGeminiApi(contents, systemPrompt, { temperature: 0.5, maxOutputTokens: 1200 });
    if (!ai.ok) {
      return sendJson(res, 503, {
        success: false,
        error: ai.error || 'Gemini unavailable',
      });
    }

    // Best-effort log to ai_conversations / ai_messages if user_id is a valid UUID
    if (isUuid(p.student_id || p.user_id)) {
      const userId = p.student_id || p.user_id;
      await supabaseRest('/ai_conversations?on_conflict=id', {
        method: 'POST',
        body: { id: conversationId, user_id: userId, title: message.slice(0, 60) },
        prefer: 'resolution=merge-duplicates,return=minimal',
      }).catch(() => {});

      await supabaseRest('/ai_messages', {
        method: 'POST',
        body: [
          { conversation_id: conversationId, sender: 'user', message },
          { conversation_id: conversationId, sender: 'assistant', message: ai.text, metadata: { model: ai.model, role } },
        ],
        prefer: 'return=minimal',
      }).catch(() => {});
    }

    return sendJson(res, 200, {
      success: true,
      reply: ai.text,
      conversation_id: conversationId,
      model: ai.model,
      role,
    });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Agent chat error' });
  }
}
