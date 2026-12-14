import crypto from 'crypto';
import { setCors, sendJson, parseBody, supabaseRest, isUuid } from './_lib/supabase.mjs';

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
    const action = String(p.action || 'exam.list').trim();

    if (action === 'exam.list') {
      const r = await supabaseRest('/exams?is_published=eq.true&order=created_at.desc&limit=50');
      return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
    }

    if (action === 'exam.submit_attempt') {
      if (!isUuid(p.exam_id) || !isUuid(p.student_id)) {
        return sendJson(res, 200, {
          success: true,
          action,
          recorded: false,
          note: 'Skipped cloud write because exam_id or student_id is a demo ID',
        });
      }
      const row = {
        id: isUuid(p.attempt_id) ? p.attempt_id : crypto.randomUUID(),
        exam_id: p.exam_id,
        student_id: p.student_id,
        score: Number(p.score ?? 0),
        total_score: Number(p.total_score ?? 100),
        passed: p.passed !== undefined ? !!p.passed : Number(p.score ?? 0) >= 50,
        started_at: p.started_at || new Date().toISOString(),
        submitted_at: p.submitted_at || new Date().toISOString(),
      };
      const r = await supabaseRest('/exam_attempts?on_conflict=id', {
        method: 'POST',
        body: row,
        prefer: 'resolution=merge-duplicates,return=representation',
      });
      return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
    }

    return sendJson(res, 400, { success: false, error: `Unsupported action: ${action}` });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Exams error' });
  }
}
