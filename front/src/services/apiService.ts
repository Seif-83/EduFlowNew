/**
 * Backend API Service
 * Calls the project's built-in Serverless Backend (`/api/*`),
 * which runs as Vercel Serverless Functions in production and via Vite middleware locally.
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export type StudentApiAction =
  | 'student.create'
  | 'student.update'
  | 'student.get'
  | 'student.search'
  | 'student.enroll'
  | 'student.enrollment.update'
  | 'student.enrollments.list'
  | 'student.enrollment.remove';

export interface StudentApiPayload {
  action: StudentApiAction;
  student_id?: string;
  full_name?: string;
  email?: string;
  phone?: string | null;
  group_id?: string;
  enrollment_id?: string;
  status?: 'active' | 'completed' | 'cancelled';
  search?: string;
  limit?: number;
  [key: string]: any;
}

export interface AuditLogPayload {
  action: string;
  entity_type: string;
  entity_id?: string | null;
  actor_id?: string | null;
  actor_role?: string | null;
  workspace_id?: string | null;
  source?: string;
  details?: Record<string, any>;
  before_data?: Record<string, any> | null;
  after_data?: Record<string, any> | null;
}

export interface AuthCheckPayload {
  access_token: string;
  required_roles?: string[];
  group_id?: string | null;
  group_requirement?: string | null;
}

const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function postApi(endpoint: string, payload: any, extraHeaders?: Record<string, string>): Promise<ApiResponse> {
  const url = `${API_BASE}/api/${endpoint.replace(/^\/+/, '')}`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...extraHeaders,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }

    if (!response.ok) {
      return {
        success: false,
        error: parsed?.error || parsed?.message || `HTTP ${response.status}`,
        data: parsed,
      };
    }

    return {
      success: parsed?.success !== false,
      data: parsed,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Backend API unreachable',
    };
  }
}

export async function checkBackendHealth(): Promise<ApiResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    const data = await res.json();
    return { success: res.ok, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Health check failed' };
  }
}

export async function callStudentApi(
  action: StudentApiAction,
  params: Omit<StudentApiPayload, 'action'> = {}
): Promise<ApiResponse> {
  return postApi('students', { action, ...params });
}

export async function callAuditApi(payload: AuditLogPayload): Promise<ApiResponse> {
  return postApi('audit', {
    ...payload,
    source: payload.source || 'web-app',
  });
}

export async function callAuthApi(payload: AuthCheckPayload): Promise<ApiResponse> {
  return postApi('auth', payload);
}

export async function callAgentChatApi(
  role: 'student' | 'teacher' | 'parent' | 'assistant' | 'admin',
  message: string,
  extra: Record<string, any> = {}
): Promise<ApiResponse> {
  return postApi('agent-chat', {
    role,
    message,
    question: message,
    ...extra,
  });
}

export async function callRagSearchApi(
  query: string,
  extra: Record<string, any> = {}
): Promise<ApiResponse> {
  return postApi('materials', {
    action: 'material.search',
    query,
    ...extra,
  });
}

export async function callMaterialListApi(
  extra: Record<string, any> = {}
): Promise<ApiResponse> {
  return postApi('materials', {
    action: 'material.list',
    ...extra,
  });
}

export async function callMaterialIngestApi(payload: {
  material_id?: string;
  title: string;
  file_url: string;
  file_type?: string;
  group_id?: string;
  course_id?: string;
  grade_level?: string;
  uploaded_by?: string;
  teacher_id?: string;
  [key: string]: any;
}): Promise<ApiResponse> {
  return postApi('materials', {
    action: 'material.ingest',
    ...payload,
  });
}

export async function callExamsApi(
  action: string,
  payload: Record<string, any> = {}
): Promise<ApiResponse> {
  return postApi('exams', { action, ...payload });
}

export async function callPaymentsApi(
  action: string,
  payload: Record<string, any> = {}
): Promise<ApiResponse> {
  return postApi('payments', { action, ...payload });
}

export async function callNotificationsApi(payload: Record<string, any>): Promise<ApiResponse> {
  return postApi('notifications', payload);
}

/** Unified event dispatcher to the built-in Serverless Backend */
export async function dispatchBackendEvent(event: string, data: Record<string, any>): Promise<ApiResponse> {
  if (event === 'student.registered' || event === 'student_registered') {
    callAuditApi({
      action: 'student.registered',
      entity_type: 'profile',
      actor_id: data.student_id || data.id || null,
      actor_role: data.role || 'student',
      details: data,
    }).catch(() => {});
  }

  if (event === 'attendance.marked' || event === 'attendance_marked') {
    callAuditApi({
      action: 'attendance.marked',
      entity_type: 'session',
      actor_id: data.teacher_id || null,
      actor_role: 'teacher',
      details: {
        session_title: data.session_title,
        group_name: data.group_name,
        date: data.date,
        records_count: data.records?.length || 0,
      },
    }).catch(() => {});
  }

  if (event === 'exam.submitted' || event === 'exam_submitted') {
    callExamsApi('exam.submit_attempt', {
      exam_id: data.exam_id,
      student_id: data.student_id,
      score: data.score,
      submitted_at: new Date().toISOString(),
    }).catch(() => {});
  }

  if (event === 'ai_tutor_chat') {
    return callAgentChatApi(
      (data.role as any) || 'student',
      data.message || data.question || '',
      data
    );
  }

  if (event === 'complaint_submitted') {
    callAuditApi({
      action: 'complaint.submitted',
      entity_type: 'complaint',
      actor_id: data.student_id || data.user_id || null,
      actor_role: 'student',
      details: data,
    }).catch(() => {});
  }

  if (event === 'note_added') {
    callAuditApi({
      action: 'note.added',
      entity_type: 'student_note',
      entity_id: data.student_id || null,
      actor_role: 'teacher',
      details: data,
    }).catch(() => {});
    callNotificationsApi({
      title: '📝 ملاحظة جديدة من المعلم',
      message: data.note || 'تمت إضافة ملاحظة أكاديمية جديدة للطالب.',
      notification_type: 'note',
      user_ids: data.student_id ? [data.student_id] : [],
    }).catch(() => {});
  }

  return { success: true, data: { event, dispatched: true } };
}
