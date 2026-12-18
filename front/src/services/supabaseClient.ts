import { createClient } from '@supabase/supabase-js';

function cleanEnv(val: any, fallback: string): string {
  if (!val || typeof val !== 'string') return fallback;
  return val.replace(/['"]/g, '').trim() || fallback;
}

const supabaseUrl = cleanEnv(
  (import.meta as any).env?.VITE_SUPABASE_URL,
  'https://zhbntxnsdznpdqmjyxpp.supabase.co'
);

const supabaseAnonKey = cleanEnv(
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY,
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpoYm50eG5zZHpucGRxbWp5eHBwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM5MzA2NjQsImV4cCI6MjEwOTUwNjY2NH0.lITIAnyggVx19D8Re8zG1qZ6tzU_3YEVe7B1kGsg8uA'
);

const supabaseServiceKey = cleanEnv(
  (import.meta as any).env?.VITE_SUPABASE_SERVICE_ROLE_KEY || (import.meta as any).env?.SUPABASE_SERVICE_ROLE_KEY,
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpoYm50eG5zZHpucGRxbWp5eHBwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzkzMDY2NCwiZXhwIjoyMTA5NTA2NjY0fQ.6HLb01zQpGGwn6Hp_HGt3MlMhl8M5i9wXMqxWEgUdwA'
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Privileged client (service role) used by the local data-sync layer so
 * writes pass Row Level Security while the app still runs without a
 * Supabase Auth session. WARNING: this key must never ship to production
 * builds; move these calls behind Serverless API routes before going live.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/**
 * Direct cloud creator for users (students, teachers, parents) into Supabase Auth & Profiles
 */
export async function createUserInSupabase(userData: {
  full_name: string;
  phone: string;
  email: string;
  password?: string;
  role?: 'student' | 'teacher' | 'parent' | 'assistant';
  subject?: string;
  grade_level?: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const role = userData.role || 'student';
    const cleanPhone = userData.phone.trim();
    let cleanEmail = userData.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const digits = cleanPhone.replace(/\D/g, '') || Date.now().toString();
      cleanEmail = `${role}.${digits}@eduflow.edu`;
    }
    const rawPwd = (userData.password || 'password123456').trim();
    const pwd = rawPwd.length < 6 ? rawPwd.padEnd(6, '0') : rawPwd;

    console.log(`[SupabaseClient] Registering ${role} (${cleanEmail}) to Supabase...`);

    // 1. Create User in Supabase Auth via Admin API
    const authRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: cleanEmail,
        password: pwd,
        email_confirm: true,
        user_metadata: {
          full_name: userData.full_name.trim(),
          role,
          phone: cleanPhone,
          ...(userData.subject ? { subject: userData.subject } : {}),
          ...(userData.grade_level ? { grade_level: userData.grade_level } : {}),
        },
      }),
    });

    let userId: string | null = null;
    const authData = await authRes.json();

    if (authRes.ok && authData?.id) {
      userId = authData.id;
    } else {
      console.log('[SupabaseClient] User might already exist in Auth, looking up Auth UUID...', authData);
      try {
        // Query auth users list to find matching user ID
        const listRes = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=50`, {
          headers: {
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
        });
        const listData = await listRes.json();
        const found = listData?.users?.find(
          (u: any) => u.email?.toLowerCase() === cleanEmail || u.user_metadata?.phone === cleanPhone
        );
        if (found?.id) {
          userId = found.id;
        }
      } catch (listErr) {
        console.warn('[SupabaseClient] Lookup in auth users failed:', listErr);
      }

      // Fallback: check profiles table
      if (!userId) {
        try {
          const checkRes = await fetch(
            `${supabaseUrl}/rest/v1/profiles?email=eq.${encodeURIComponent(cleanEmail)}&select=id`,
            {
              headers: {
                'apikey': supabaseServiceKey,
                'Authorization': `Bearer ${supabaseServiceKey}`,
              },
            }
          );
          const existingUsers = await checkRes.json();
          if (Array.isArray(existingUsers) && existingUsers.length > 0) {
            userId = existingUsers[0].id;
          }
        } catch (checkErr) {
          console.warn('[SupabaseClient] Check existing profile error:', checkErr);
        }
      }
    }

    if (!userId) {
      console.warn('[SupabaseClient] Could not obtain Supabase user ID:', authData?.message || authData?.msg);
      return { success: false, error: authData?.message || 'Failed to create auth user in Supabase' };
    }

    console.log(`[SupabaseClient] Auth UUID secured: ${userId}. Upserting profile...`);

    // 2. Upsert directly into public.profiles table
    const profRes = await fetch(`${supabaseUrl}/rest/v1/profiles`, {
      method: 'POST',
      headers: {
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json; charset=utf-8',
        'Prefer': 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        id: userId,
        full_name: userData.full_name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        role,
        // Store teacher's subject & selected grades (or student's grade) in profiles.grade_level
        ...((userData.grade_level || userData.subject) ? { grade_level: userData.grade_level || userData.subject } : {}),
      }),
    });

    if (!profRes.ok) {
      const profErr = await profRes.json();
      console.warn('[SupabaseClient] Profile upsert note:', profErr);
    } else {
      console.log(`[SupabaseClient] Successfully synchronized profile for ${userData.full_name} (${userId})`);
    }

    return { success: true, id: userId };
  } catch (err: any) {
    console.warn('[SupabaseClient] Supabase direct register error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Upload a study material file (مذكرة) to Supabase Storage.
 * Bucket: course-materials (created by supabase/setup2.sql).
 * Returns the public URL on success.
 */
export async function uploadMaterialFileToSupabase(file: File, teacherId: string): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const bucket = 'course-materials';
    const asciiName = file.name
      .normalize('NFKD')
      .replace(/[^\x00-\x7F]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^[_.-]+|[_.-]+$/g, '');
    const safeName = (asciiName || 'material').slice(0, 120);
    const safeTeacherId = (teacherId || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    const path = `materials/${safeTeacherId}/${Date.now()}-${safeName}`;
    if (!path || path.startsWith('/') || path.includes('?') || path.includes('#')) {
      return { success: false, error: 'Invalid storage object key' };
    }
    const { error } = await supabaseAdmin.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });
    if (error) {
      if (/invalid.*key|signature|jwt|apikey/i.test(error.message)) {
        return {
          success: false,
          error: 'Supabase rejected the configured key. Replace VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_SUPABASE_SERVICE_ROLE_KEY with keys from the same Supabase project.',
        };
      }
      return { success: false, error: error.message };
    }
    const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(path);
    return { success: true, url: data.publicUrl };
  } catch (err: any) {
    return { success: false, error: err?.message || 'storage upload failed' };
  }
}

/**
 * Round 17: remove an uploaded file from the course-materials bucket, given its
 * public URL. Returns ok:true also when the URL is not one of our bucket files
 * (an external Drive/YouTube link): nothing to delete then.
 */
export async function deleteMaterialFileFromSupabase(url?: string | null): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  try {
    if (!url) return { ok: true, skipped: true };
    const marker = '/storage/v1/object/public/course-materials/';
    const i = url.indexOf(marker);
    if (i < 0) return { ok: true, skipped: true };
    const path = decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
    if (!path) return { ok: true, skipped: true };
    const { error } = await supabaseAdmin.storage.from('course-materials').remove([path]);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'storage delete failed' };
  }
}

/**
 * Round 11: verify a staff account's password against Supabase Auth.
 * Used by remote login for teacher/assistant accounts created by the admin,
 * so the password check happens on the server, not in the browser.
 */
export async function verifySupabasePassword(email: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'apikey': supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    if (!res.ok) {
      return { success: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return data?.access_token ? { success: true } : { success: false, error: 'no token' };
  } catch (err: any) {
    return { success: false, error: err?.message || 'network error' };
  }
}

/**
 * Delete a user from Supabase Auth (admin API). The profiles row and all
 * linked data cascade in the database; tolerate "not found" errors.
 */
export async function deleteAuthUserInSupabase(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, {
      method: 'DELETE',
      headers: {
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
      },
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { success: false, error: body || `HTTP ${res.status}` };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'auth delete failed' };
  }
}

/**
 * Backwards compatible alias for createStudentInSupabase
 */
export async function createStudentInSupabase(studentData: {
  full_name: string;
  phone: string;
  email: string;
  password?: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  return createUserInSupabase({ ...studentData, role: 'student' });
}

/**
 * Clean up test students from Supabase Auth & Profiles on Reset Data
 */
export async function resetSupabaseTestStudents(): Promise<void> {
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      headers: {
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
      },
    });
    const data = await res.json();
    if (!data.users || !Array.isArray(data.users)) return;

    const testUsers = data.users.filter(
      (u: any) => u.email && u.email.startsWith('stu.')
    );

    for (const u of testUsers) {
      await fetch(`${supabaseUrl}/auth/v1/admin/users/${u.id}`, {
        method: 'DELETE',
        headers: {
          'apikey': supabaseServiceKey,
          'Authorization': `Bearer ${supabaseServiceKey}`,
        },
      });
    }
  } catch (err) {
    console.warn('Failed to clean test students in Supabase:', err);
  }
}
