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
    const title = String(p.title || 'إشعار جديد').trim();
    const message = String(p.message || '').trim();
    const type = String(p.notification_type || p.type || 'general');
    const userIds = Array.isArray(p.user_ids)
      ? p.user_ids.filter(isUuid)
      : isUuid(p.user_id)
      ? [p.user_id]
      : [];

    if (userIds.length === 0) {
      return sendJson(res, 200, { success: true, delivered: 0, note: 'No valid UUID recipients' });
    }

    const rows = userIds.map((uid) => ({
      id: crypto.randomUUID(),
      user_id: uid,
      title,
      message,
      notification_type: type,
      is_read: false,
      related_url: p.related_url || null,
    }));

    const r = await supabaseRest('/notifications', { method: 'POST', body: rows });
    return sendJson(res, r.ok ? 200 : r.status, {
      success: r.ok,
      delivered: r.ok ? rows.length : 0,
      data: r.data,
    });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Notifications error' });
  }
}
