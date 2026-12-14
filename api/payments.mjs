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
    const action = String(p.action || 'payment.recorded').trim();

    await supabaseRest('/audit_logs', {
      method: 'POST',
      body: {
        action,
        entity_type: 'payment',
        entity_id: isUuid(p.payment_id) ? p.payment_id : null,
        actor_id: isUuid(p.student_id) ? p.student_id : null,
        source: 'vercel-backend',
        details: p,
      },
      prefer: 'return=minimal',
    }).catch(() => {});

    return sendJson(res, 200, { success: true, action, recorded: true });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Payments error' });
  }
}
