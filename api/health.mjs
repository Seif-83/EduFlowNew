import { setCors, sendJson, GEMINI_API_KEY, SUPABASE_URL } from './_lib/supabase.mjs';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    setCors(res);
    res.statusCode = 204;
    return res.end();
  }
  return sendJson(res, 200, {
    success: true,
    ok: true,
    runtime: 'vercel-serverless',
    supabaseUrl: SUPABASE_URL,
    geminiConfigured: !!GEMINI_API_KEY,
    timestamp: new Date().toISOString(),
  });
}
