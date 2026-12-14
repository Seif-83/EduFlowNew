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
    const action = String(p.action || p.operation || p.event || '').trim();
    if (!action) {
      return sendJson(res, 400, { success: false, error: 'Missing action' });
    }

    const enc = (v) => encodeURIComponent(String(v));

    switch (action) {
      case 'student.create':
      case 'user.create':
      case 'teacher.create':
      case 'parent.create': {
        const role = p.role || (action.startsWith('teacher') ? 'teacher' : action.startsWith('parent') ? 'parent' : 'student');
        const cleanId = isUuid(p.student_id) ? p.student_id : isUuid(p.id) ? p.id : crypto.randomUUID();
        if (!p.full_name || !String(p.full_name).trim()) {
          return sendJson(res, 400, { success: false, error: 'full_name is required.' });
        }
        if (!p.email || !String(p.email).trim()) {
          return sendJson(res, 400, { success: false, error: 'email is required.' });
        }
        const body = {
          id: cleanId,
          full_name: String(p.full_name).trim(),
          email: String(p.email).trim().toLowerCase(),
          role,
          ...(p.phone !== undefined ? { phone: p.phone === null ? null : String(p.phone).trim() } : {}),
        };
        const r = await supabaseRest('/profiles?on_conflict=id', {
          method: 'POST',
          body,
          prefer: 'resolution=merge-duplicates,return=representation',
        });
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      case 'student.update': {
        if (!isUuid(p.student_id)) return sendJson(res, 400, { success: false, error: 'student_id must be a valid UUID.' });
        const body = {};
        for (const key of ['full_name', 'email', 'phone']) {
          if (Object.prototype.hasOwnProperty.call(p, key)) {
            body[key] = key === 'email' && p[key] ? String(p[key]).trim().toLowerCase() : p[key];
          }
        }
        if (!Object.keys(body).length) return sendJson(res, 400, { success: false, error: 'Provide full_name, email, or phone.' });
        const r = await supabaseRest(`/profiles?id=eq.${enc(p.student_id)}&role=eq.student`, { method: 'PATCH', body });
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      case 'student.get': {
        if (!isUuid(p.student_id)) return sendJson(res, 400, { success: false, error: 'student_id must be a valid UUID.' });
        const r = await supabaseRest(`/profiles?id=eq.${enc(p.student_id)}&role=eq.student&select=id,full_name,email,phone,role,created_at`);
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      case 'student.search': {
        const term = String(p.search || '').trim();
        if (term.length < 2) return sendJson(res, 400, { success: false, error: 'search must contain at least 2 characters.' });
        const limit = Math.min(Math.max(Number(p.limit) || 25, 1), 100);
        const r = await supabaseRest(
          `/profiles?role=eq.student&select=id,full_name,email,phone,created_at&or=(full_name.ilike.*${enc(term)}*,email.ilike.*${enc(term)}*,phone.ilike.*${enc(term)}*)&order=full_name.asc&limit=${limit}`
        );
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      case 'student.enroll': {
        if (!isUuid(p.student_id) || !isUuid(p.group_id)) {
          return sendJson(res, 400, { success: false, error: 'student_id and group_id must be valid UUIDs.' });
        }
        const r = await supabaseRest('/enrollments?on_conflict=student_id,group_id', {
          method: 'POST',
          body: { student_id: p.student_id, group_id: p.group_id, status: 'active' },
          prefer: 'resolution=merge-duplicates,return=representation',
        });
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      case 'student.enrollment.update':
      case 'student.enrollment.remove': {
        if (!isUuid(p.enrollment_id)) return sendJson(res, 400, { success: false, error: 'enrollment_id must be a valid UUID.' });
        const status = action === 'student.enrollment.remove' ? 'cancelled' : p.status;
        if (!['active', 'completed', 'cancelled'].includes(status)) {
          return sendJson(res, 400, { success: false, error: 'Invalid status' });
        }
        const r = await supabaseRest(`/enrollments?id=eq.${enc(p.enrollment_id)}`, {
          method: 'PATCH',
          body: { status },
        });
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      case 'student.enrollments.list': {
        if (!isUuid(p.student_id)) return sendJson(res, 400, { success: false, error: 'student_id must be a valid UUID.' });
        const r = await supabaseRest(
          `/enrollments?student_id=eq.${enc(p.student_id)}&select=id,student_id,group_id,enrolled_at,status,course_groups(id,name,workspace_id,course_id)&order=enrolled_at.desc`
        );
        return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
      }

      default:
        return sendJson(res, 400, { success: false, error: `Unsupported action: ${action}` });
    }
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Internal server error' });
  }
}
