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
    const row = {
      action: String(p.action || 'system.event'),
      entity_type: String(p.entity_type || 'system'),
      entity_id: isUuid(p.entity_id) ? p.entity_id : null,
      actor_id: isUuid(p.actor_id) ? p.actor_id : null,
      actor_role: p.actor_role || null,
      source: p.source || 'vercel-backend',
      details: p.details && typeof p.details === 'object' ? p.details : {},
      before_data: p.before_data || null,
      after_data: p.after_data || null,
    };

    const r = await supabaseRest('/audit_logs', { method: 'POST', body: row });
    return sendJson(res, r.ok ? 200 : r.status, {
      success: r.ok,
      logged: r.ok,
      data: r.data,
    });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Audit log error' });
  }
}
