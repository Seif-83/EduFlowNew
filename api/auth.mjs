import { setCors, sendJson, parseBody, supabaseRest, SUPABASE_URL, SUPABASE_SERVICE_KEY, isUuid } from './_lib/supabase.mjs';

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
    const body = await parseBody(req);
    const token = body.access_token || req.headers.authorization?.replace(/^Bearer\s+/i, '') || '';
    const requiredRoles = Array.isArray(body.required_roles) ? body.required_roles : [];

    // Health-check / demo token check
    if (!token || token === 'test_token') {
      return sendJson(res, 200, {
        success: true,
        authorized: true,
        mode: 'health_check',
        required_roles: requiredRoles,
      });
    }

    // Verify JWT against Supabase Auth
    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!authRes.ok) {
      return sendJson(res, 401, { success: false, authorized: false, error: 'Invalid or expired access token' });
    }
    const user = await authRes.json();

    let role = user.user_metadata?.role || 'student';
    if (isUuid(user.id)) {
      const prof = await supabaseRest(`/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,role,full_name`);
      if (prof.ok && Array.isArray(prof.data) && prof.data[0]?.role) {
        role = prof.data[0].role;
      }
    }

    if (requiredRoles.length > 0 && !requiredRoles.includes(role)) {
      return sendJson(res, 403, { success: false, authorized: false, role, error: 'Insufficient role permissions' });
    }

    return sendJson(res, 200, {
      success: true,
      authorized: true,
      user_id: user.id,
      email: user.email,
      role,
    });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Auth check failed' });
  }
}
