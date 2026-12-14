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
    const action = String(p.action || 'material.list').trim();
    const enc = (v) => encodeURIComponent(String(v));

    if (action === 'material.list') {
      const filters = [];
      if (isUuid(p.group_id)) filters.push(`group_id=eq.${enc(p.group_id)}`);
      if (p.grade_level) filters.push(`grade_level=eq.${enc(p.grade_level)}`);
      const q = filters.length ? `&${filters.join('&')}` : '';
      const r = await supabaseRest(`/course_materials?select=*${q}&order=created_at.desc&limit=50`);
      return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
    }

    if (action === 'material.search' || action === 'rag.search') {
      const term = String(p.query || p.search || '').trim();
      const path = term
        ? `/course_materials?select=id,title,description,file_url,file_type,grade_level,rag_status&or=(title.ilike.*${enc(term)}*,description.ilike.*${enc(term)}*)&limit=15`
        : `/course_materials?select=id,title,description,file_url,file_type,grade_level,rag_status&order=created_at.desc&limit=15`;
      const r = await supabaseRest(path);
      return sendJson(res, r.ok ? 200 : r.status, {
        success: r.ok,
        action,
        matches: Array.isArray(r.data) ? r.data : [],
        data: r.data,
      });
    }

    if (action === 'material.ingest' || action === 'material.upload') {
      const id = isUuid(p.material_id) ? p.material_id : crypto.randomUUID();
      const row = {
        id,
        title: String(p.title || 'محتوى تعليمي').trim(),
        description: p.description || null,
        file_url: p.file_url || '',
        file_type: p.file_type || (String(p.file_url || '').includes('youtu') ? 'video' : 'pdf'),
        group_id: isUuid(p.group_id) ? p.group_id : null,
        course_id: isUuid(p.course_id) ? p.course_id : null,
        grade_level: p.grade_level || null,
        uploaded_by: isUuid(p.uploaded_by) ? p.uploaded_by : null,
        rag_status: 'completed',
        rag_processed_at: new Date().toISOString(),
        rag_chunk_count: 1,
      };
      const r = await supabaseRest('/course_materials?on_conflict=id', {
        method: 'POST',
        body: row,
        prefer: 'resolution=merge-duplicates,return=representation',
      });
      return sendJson(res, r.ok ? 200 : r.status, { success: r.ok, action, data: r.data });
    }

    return sendJson(res, 400, { success: false, error: `Unsupported action: ${action}` });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: err?.message || 'Materials error' });
  }
}
