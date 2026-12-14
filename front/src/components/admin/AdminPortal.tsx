import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  CreditCard,
  DollarSign,
  LifeBuoy,
  Cpu,
  CheckCircle,
  AlertTriangle,
  Play,
  Check,
  X,
  RefreshCw,
  Search,
  Filter,
  Send,
  Zap,
  Bot,
  BookOpen,
  FileText,
  Bell,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Profile, StudentPayment } from '../../types/database';
import { db } from '../../services/mockDatabase';
import { fetchAdminMonitor } from '../../services/accessService';
import { AdminCommerceMonitor } from './AdminCommerceMonitor';
import {
  dispatchBackendEvent,
  callStudentApi,
  callAuditApi,
  callAuthApi,
  callAgentChatApi,
  callRagSearchApi,
  callExamsApi,
  callNotificationsApi,
} from '../../services/apiService';

interface AdminPortalProps {
  currentAdmin: Profile;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ currentAdmin }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'addstaff' | 'billing' | 'teachers' | 'complaints' | 'automation'>(
    () => (localStorage.getItem('eduflow_admin_tab') as any) || 'overview'
  );

  React.useEffect(() => {
    localStorage.setItem('eduflow_admin_tab', activeTab);
  }, [activeTab]);

  // Search & filter
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');

  const [earningActionId, setEarningActionId] = useState<string | null>(null);

  // User management actions (delete / change role)
  const [userActionMsg, setUserActionMsg] = useState('');
  const handleDeleteUser = async (userId: string, name: string) => {
    const summary = db.describeUserDeletion(userId);
    if (!window.confirm(`حذف (${name}) نهائياً؟\n${summary}\nلا يمكن التراجع.`)) return;
    setUserActionMsg('جاري الحذف من السيرفر...');
    try {
      const res = await db.deleteUserByAdmin(userId, currentAdmin.id);
      setUserActionMsg(res.message);
      setTimeout(() => setUserActionMsg(''), res.success ? 4000 : 9000);
    } catch (err: any) {
      setUserActionMsg('حصل خطأ غير متوقع أثناء الحذف: ' + (err?.message || err));
      setTimeout(() => setUserActionMsg(''), 9000);
    }
  };
  const handleChangeUserRole = (userId: string, newRole: 'student' | 'teacher' | 'parent' | 'assistant' | 'admin') => {
    const res = db.updateUserRoleByAdmin(userId, newRole, currentAdmin.id);
    setUserActionMsg(res.message);
    setTimeout(() => setUserActionMsg(''), 3500);
  };

  // Add teacher / assistant (Round 11): accounts are created in Supabase so
  // staff can log in from any device.
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<'teacher' | 'assistant'>('teacher');
  const [staffSubject, setStaffSubject] = useState('');
  const [staffGrades, setStaffGrades] = useState<string[]>([]);
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffMsg, setStaffMsg] = useState('');
  const [staffMsgOk, setStaffMsgOk] = useState(true);
  const [, forceStaffListRefresh] = useState(0);
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (staffBusy) return;
    setStaffBusy(true);
    setStaffMsg('');
    try {
      const res = await db.createStaffByAdmin(
        {
          full_name: staffName,
          phone: staffPhone,
          email: staffEmail,
          password: staffPassword,
          role: staffRole,
          subject: staffSubject,
          grades: staffGrades,
        },
        currentAdmin.id
      );
      setStaffMsg(res.message);
      setStaffMsgOk(res.success);
      if (res.success) {
        setStaffName('');
        setStaffPhone('');
        setStaffEmail('');
        setStaffPassword('');
        setStaffSubject('');
        setStaffGrades([]);
        forceStaffListRefresh((n) => n + 1);
      }
    } catch (err: any) {
      setStaffMsg('حصل خطأ غير متوقع: ' + (err?.message || err));
      setStaffMsgOk(false);
    } finally {
      setStaffBusy(false);
    }
  };

  // Complaint Resolution
  const [selectedComplaintId, setSelectedComplaintId] = useState('');
  const [adminResponseText, setAdminResponseText] = useState('');
  const [complaintStatus, setComplaintStatus] = useState<'in_progress' | 'resolved' | 'closed'>('resolved');
  const [complaintSuccessMsg, setComplaintSuccessMsg] = useState('');

  // Automation Simulation
  const [automationLogs, setAutomationLogs] = useState(() => db.getAutomationLogs());
  const [autoSimMsg, setAutoSimMsg] = useState('');

  // Database queries
  const allProfiles = db.getProfiles();
  const allEarnings = db.getTeacherEarnings();
  const allComplaints = db.getComplaints();
  const allGroups = db.getGroups();
  const allCourses = db.getCourses();

  // Metrics
  const studentsCount = allProfiles.filter((p) => p.role === 'student').length;
  const teachersCount = allProfiles.filter((p) => p.role === 'teacher').length;
  const parentsCount = allProfiles.filter((p) => p.role === 'parent').length;
  // Read-only monitoring data (prices, codes and payments live on the server)
  const [monitor, setMonitor] = useState<Awaited<ReturnType<typeof fetchAdminMonitor>> | null>(null);
  const [monitorLoading, setMonitorLoading] = useState(false);
  const refreshMonitor = useCallback(async () => {
    setMonitorLoading(true);
    try {
      setMonitor(await fetchAdminMonitor());
    } finally {
      setMonitorLoading(false);
    }
  }, []);
  useEffect(() => {
    refreshMonitor();
  }, [refreshMonitor, activeTab]);
  const totalCollected = (monitor?.payments || []).reduce((acc, p) => acc + Number(p.amount), 0);
  const codesUsed = (monitor?.codes || []).filter((c) => c.status === 'used').length;

  // Filtered users
  const filteredUsers = allProfiles.filter((p) => {
    if (userRoleFilter !== 'all' && p.role !== userRoleFilter) return false;
    if (userSearch) {
      const q = userSearch.toLowerCase();
      return p.full_name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q) || (p.phone && p.phone.includes(q));
    }
    return true;
  });

  // Handle Resolve Complaint
  const handleResolveComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaintId) return;

    db.updateComplaint(selectedComplaintId, complaintStatus, adminResponseText, currentAdmin.id);
    setComplaintSuccessMsg('تم تحديث حالة الشكوى وحفظ الرد الرسمي وإشعار مقدم الطلب! ✉️');
    setSelectedComplaintId('');
    setAdminResponseText('');
    setTimeout(() => setComplaintSuccessMsg(''), 4000);
  };

  // Trigger Automation Test
  const [testingWorkflow, setTestingWorkflow] = useState<string | null>(null);

  const handleTestStudentWorkflow = async () => {
    setTestingWorkflow('students');
    db.addAutomationLog({
      trigger_name: 'SW-08: Student Management (Search Test)',
      source: 'backend',
      payload_summary: 'إرسال استعلام بحث بالاسم "Ahmed" إلى مسار الـ API إدارة الطلاب Backend API',
      status: 'success',
    });
    const res = await callStudentApi('student.search', { search: 'Ahmed', limit: 5 });
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم استلام رد ناجح من مسار الـ API إدارة الطلاب (SW-08)!'
        : '⚠️ تم إرسال الطلب لـ Backend API (تأكد من تشغيل Backend API أو وضع الاختبار): ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleTestAuditWorkflow = async () => {
    setTestingWorkflow('audit');
    db.addAutomationLog({
      trigger_name: 'SW-06: Audit Logging Test',
      source: 'backend',
      payload_summary: 'تسجيل حدث تدقيق جديد عبر مسار الـ API Audit Logging في Supabase',
      status: 'success',
    });
    const isUuid = (val: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
    const res = await callAuditApi({
      action: 'audit.admin_health_check',
      entity_type: 'system',
      actor_id: isUuid(currentAdmin.id) ? currentAdmin.id : null,
      actor_role: 'admin',
      details: { admin_username: currentAdmin.full_name, checked_at: new Date().toISOString() },
    });
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم تسجيل حدث التدقيق بنجاح في Supabase عبر Backend API (SW-06)!'
        : '⚠️ تم إرسال الطلب لـ Backend API (تأكد من تشغيل Backend API): ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleTestAuthWorkflow = async () => {
    setTestingWorkflow('auth');
    db.addAutomationLog({
      trigger_name: 'WF-03: Auth & Access Control Check',
      source: 'backend',
      payload_summary: 'فحص صلاحيات الوصول ورتبة الحساب عبر مسار الـ API Auth & Access',
      status: 'success',
    });
    const res = await callAuthApi({
      access_token: 'test_token',
      required_roles: ['admin'],
    });
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم فحص الصلاحيات والتوثيق بنجاح عبر Backend API (WF-03)!'
        : '⚠️ تم إرسال الطلب لـ Backend API: ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleTestAgentChatWorkflow = async () => {
    setTestingWorkflow('agent-chat');
    db.addAutomationLog({
      trigger_name: 'AI-Agents: Multi-Persona Hub (Student Chat)',
      source: 'backend',
      payload_summary: 'إرسال سؤال للمساعد الذكي متعدد الأدوار عبر Backend API',
      status: 'success',
    });
    const res = await callAgentChatApi('student', 'ما هي قوانين الحركة الأساسية؟');
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم استلام رد ناجح من مسار الـ API المساعد الذكي متعدد الأدوار (AI Agents Hub)!'
        : '⚠️ تم إرسال الطلب لـ Backend API: ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleTestRagWorkflow = async () => {
    setTestingWorkflow('rag');
    db.addAutomationLog({
      trigger_name: 'RAG: Semantic Curriculum Search',
      source: 'backend',
      payload_summary: 'بحث دلالي ذكي في مذكرات المنهج عبر مسار الـ API Material & RAG Hub',
      status: 'success',
    });
    const res = await callRagSearchApi('قوانين الضغط والغازات');
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم استلام نتائج البحث الدلالي بنجاح من مسار الـ API RAG Hub!'
        : '⚠️ تم إرسال الطلب لـ Backend API: ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleTestExamsHub = async () => {
    setTestingWorkflow('exams');
    db.addAutomationLog({
      trigger_name: 'Exams: Assessment Draft Creation',
      source: 'backend',
      payload_summary: 'توليد مسودة اختبار تفاعلي عبر مسار الـ API Exams & Assessment Hub',
      status: 'success',
    });
    const res = await callExamsApi('exam.create_draft', { title: 'اختبار تجريبي' });
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم استدعاء مسار الامتحانات والتقييم بنجاح عبر Backend API!'
        : '⚠️ تم إرسال الطلب لـ Backend API: ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleTestNotificationsHub = async () => {
    setTestingWorkflow('notify');
    db.addAutomationLog({
      trigger_name: 'Notifications: On-Demand Dispatch',
      source: 'backend',
      payload_summary: 'إرسال تنبيه فوري عبر مسار الـ API Notifications & Reports Hub',
      status: 'success',
    });
    const res = await callNotificationsApi({ title: 'تنبيه تجريبي', message: 'فحص دورة الإشعارات' });
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg(
      res.success
        ? '✅ تم إرسال الإشعار بنجاح عبر مسار الـ API Notifications Hub!'
        : '⚠️ تم إرسال الطلب لـ Backend API: ' + (res.error || '')
    );
    setTestingWorkflow(null);
    setTimeout(() => setAutoSimMsg(''), 5000);
  };

  const handleSimulateWebhook = () => {
    db.addAutomationLog({
      trigger_name: 'Test Webhook: Backend API Pipeline Sync & Report Run',
      source: 'backend',
      payload_summary: 'فحص دوري لكافة درجات الطلاب ومزامنة بيانات الغياب والمصروفات مع جداول Google Sheets',
      status: 'success',
    });
    // Send live ping to Backend API
    dispatchBackendEvent('test_ping', {
      admin_name: currentAdmin.full_name,
      admin_id: currentAdmin.id,
      action: 'manual_pipeline_test',
    });
    setAutomationLogs(db.getAutomationLogs());
    setAutoSimMsg('تم تشغيل سيناريو الأتمتة وإرساله لـ Backend API المحلي وتوثيقه في السجل! ⚡');
    setTimeout(() => setAutoSimMsg(''), 4000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 stagger">
      {/* Admin Header */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100 text-purple-700 border-2 border-purple-200 flex items-center justify-center text-3xl shadow-sm shrink-0">
            {currentAdmin.avatar || '⚡'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {currentAdmin.full_name}
              </h2>
              <span className="bg-purple-50 text-purple-800 border border-purple-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                إدارة النظام العليا
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              التحكم في المستخدمين، مراقبة المدفوعات والأكواد، مستحقات المعلمين، الشكاوى، وخطوط الأتمتة
            </p>
          </div>
        </div>

        <button
          onClick={handleSimulateWebhook}
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          <span>تشغيل اختبار أتمتة Backend API</span>
        </button>
      </div>

      {autoSimMsg && (
        <div className="p-3 bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold rounded-xl animate-in fade-in">
          {autoSimMsg}
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block mb-1">إجمالي الطلاب</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-blue-600">{studentsCount}</span>
            <Users className="w-5 h-5 text-blue-500/50" />
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block mb-1">المعلمون المعتمدون</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-600">{teachersCount}</span>
            <Users className="w-5 h-5 text-emerald-500/50" />
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block mb-1">مدفوعات الحصص المسجلة</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-600">{totalCollected} EGP</span>
            <CreditCard className="w-5 h-5 text-emerald-500/50" />
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-500 block mb-1">أكواد الفتح المستخدمة</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-600">{codesUsed}</span>
            <AlertTriangle className="w-5 h-5 text-red-500/50" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'overview', label: '📊 ملخص المنظومة', icon: Shield },
          { id: 'users', label: '👥 إدارة المستخدمين والصلاحيات', icon: Users },
          { id: 'addstaff', label: '➕ إضافة معلم / مساعد', icon: UserPlus },
          { id: 'billing', label: '🔑 مراقبة المدفوعات والأكواد', icon: CreditCard },
          { id: 'teachers', label: '💼 صرف مستحقات المعلمين', icon: DollarSign },
          { id: 'complaints', label: `🎫 مكتب الشكاوى (${allComplaints.filter((c) => c.status !== 'resolved').length})`, icon: LifeBuoy },
          { id: 'automation', label: '⚙️ مركز العمليات والـ Backend API', icon: Cpu },
        ].map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <TabIcon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: System Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900">
              🏫 الكورسات والمجموعات الدراسية النشطة
            </h3>
            <div className="space-y-3">
              {allGroups.map((g) => (
                <div key={g.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <h4 className="font-bold text-slate-900">{g.name}</h4>
                    <span className="text-slate-500">المعلم: {g.teacher_name}</span>
                  </div>
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full font-bold">
                    نشط • {g.active_students || 2} طلاب
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900">
              ⚡ تكامل الأتمتة والذكاء الاصطناعي (Active Webhooks)
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <span>Webhook: كويز مجتاز ➔ إشعار ولي الأمر بـ Gmail</span>
                <span className="text-emerald-700 font-bold">متصل بـ Backend API 🟢</span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <span>Sync: رصد الدرجات ➔ شيت الكنترول المركزي Google Sheets</span>
                <span className="text-emerald-700 font-bold">مفعل 🟢</span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <span>RAG Service: توليد الفهارس المتجهة للمذكرات</span>
                <span className="text-blue-700 font-bold">Gemini Flash 🟢</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Users Management */}
      {activeTab === 'users' && (
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-slate-900">
                  👥 سجل المستخدمين والصلاحيات
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                  {filteredUsers.length} مستخدم
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                إدارة حسابات الطلاب والمعلمين والمساعدين وأولياء الأمور
              </p>
            </div>

            <div className="flex flex-col xs:flex-row sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="بحث بالاسم أو البريد أو الهاتف..."
                  className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-purple-400 focus:outline-none"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                <option value="all">جميع الصلاحيات</option>
                <option value="student">طلاب</option>
                <option value="teacher">معلمون</option>
                <option value="assistant">مساعدون</option>
                <option value="parent">أولياء أمور</option>
                <option value="admin">إدارة</option>
              </select>
            </div>
          </div>

          {userActionMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl">
              {userActionMsg}
            </div>
          )}

          {/* Mobile Cards View */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map((u) => {
              const roleMeta =
                u.role === 'student'
                  ? { label: 'طالب', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                  : u.role === 'teacher'
                  ? { label: 'معلم', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                  : u.role === 'assistant'
                  ? { label: 'مساعد', cls: 'bg-teal-50 text-teal-700 border-teal-200' }
                  : u.role === 'parent'
                  ? { label: 'ولي أمر', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
                  : { label: 'إدارة', cls: 'bg-purple-50 text-purple-700 border-purple-200' };

              return (
                <div key={u.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-base shrink-0">
                        {u.avatar || '👤'}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">{u.full_name}</div>
                        <div className="text-[11px] text-slate-500 truncate" dir="ltr">{u.email}</div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border whitespace-nowrap shrink-0 ${roleMeta.cls}`}>
                      {roleMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-mono" dir="ltr">
                      📱 {u.phone || 'غير مسجل'}
                    </span>
                    <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-semibold">
                      🎓 {u.grade_level || 'مسجل بالنظام'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-end gap-2">
                    {u.role === 'admin' ? (
                      <span className="text-slate-400 text-[11px] font-bold">حساب محمي</span>
                    ) : (
                      <>
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeUserRole(u.id, e.target.value as any)}
                          className="flex-1 p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                        >
                          <option value="student">طالب</option>
                          <option value="teacher">معلم</option>
                          <option value="parent">ولي أمر</option>
                          <option value="assistant">مساعد</option>
                        </select>
                        <button
                          onClick={() => handleDeleteUser(u.id, u.full_name)}
                          title="حذف المستخدم نهائياً"
                          className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-bold">
                  <th className="py-3 px-3 rounded-r-xl">المستخدم</th>
                  <th className="py-3 px-3">البريد الإلكتروني</th>
                  <th className="py-3 px-3">الهاتف</th>
                  <th className="py-3 px-3 text-center">الصلاحية</th>
                  <th className="py-3 px-3">المرحلة / البيانات</th>
                  <th className="py-3 px-3 rounded-l-xl text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const roleMeta =
                    u.role === 'student'
                      ? { label: 'طالب', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                      : u.role === 'teacher'
                      ? { label: 'معلم', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                      : u.role === 'assistant'
                      ? { label: 'مساعد', cls: 'bg-teal-50 text-teal-700 border-teal-200' }
                      : u.role === 'parent'
                      ? { label: 'ولي أمر', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
                      : { label: 'إدارة', cls: 'bg-purple-50 text-purple-700 border-purple-200' };
                  const parts = (u.grade_level || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean);

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center text-base shrink-0">
                            {u.avatar || '👤'}
                          </span>
                          <span className="font-bold text-slate-900 whitespace-nowrap">{u.full_name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          dir="ltr"
                          title={u.email}
                          className="inline-block max-w-[200px] truncate text-slate-600 font-mono text-[11px]"
                        >
                          {u.email}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span dir="ltr" className="text-slate-600 font-mono whitespace-nowrap">
                          {u.phone || 'غير مسجل'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center px-3 py-1 rounded-full font-bold text-[11px] border whitespace-nowrap ${roleMeta.cls}`}
                        >
                          {roleMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        {parts.length > 1 ? (
                          <div className="flex flex-wrap gap-1 max-w-[260px]">
                            {parts.map((pt, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-slate-700 text-[10px] font-bold whitespace-nowrap"
                              >
                                {pt}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-600 font-medium">{u.grade_level || 'مسجل بالنظام'}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-left">
                        {u.role === 'admin' ? (
                          <span className="text-slate-400 text-[11px] font-bold whitespace-nowrap">حساب محمي</span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <select
                              value={u.role}
                              onChange={(e) => handleChangeUserRole(u.id, e.target.value as any)}
                              title="تغيير الصلاحية"
                              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer hover:border-purple-300"
                            >
                              <option value="student">طالب</option>
                              <option value="teacher">معلم</option>
                              <option value="parent">ولي أمر</option>
                              <option value="assistant">مساعد</option>
                            </select>
                            <button
                              onClick={() => handleDeleteUser(u.id, u.full_name)}
                              title="حذف المستخدم نهائياً"
                              className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2b: Add teacher / assistant */}
      {activeTab === 'addstaff' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-lg font-black text-slate-900">➕ إنشاء حساب معلم أو مساعد</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              الحساب بيتسجل على السيرفر (Supabase) مباشرة، فالموظف يقدر يدخل بيه من أي جهاز: البريد أو رقم الهاتف + كلمة المرور.
            </p>
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStaffRole('teacher')}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs border-2 transition-all cursor-pointer ${
                    staffRole === 'teacher'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  👨‍🏫 معلم
                </button>
                <button
                  type="button"
                  onClick={() => setStaffRole('assistant')}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs border-2 transition-all cursor-pointer ${
                    staffRole === 'assistant'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  🧑‍💻 مساعد
                </button>
              </div>
              <input
                type="text"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder={staffRole === 'teacher' ? 'اسم المعلم بالكامل' : 'اسم المساعد بالكامل'}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
              />
              <input
                type="tel"
                value={staffPhone}
                onChange={(e) => setStaffPhone(e.target.value)}
                placeholder="رقم الهاتف (يستخدمه في تسجيل الدخول)"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
              />
              <input
                type="email"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="البريد الإلكتروني (اختياري - بيتولّد تلقائياً لو سيبته فاضي)"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
              />
              {staffRole === 'teacher' && (
                <>
                  <select
                    value={staffSubject}
                    onChange={(e) => setStaffSubject(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
                  >
                    <option value="">اختار مادة المعلم...</option>
                    {['لغة عربية', 'لغة إنجليزية', 'رياضيات', 'علوم', 'دراسات اجتماعية', 'لغة فرنسية', 'لغة ألمانية', 'فيزياء', 'كيمياء', 'أحياء', 'حاسب آلي', 'مادة أخرى'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>

                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        المراحل الدراسية التي يدرسها المعلم (يمكن اختيار أكثر من مرحلة) *
                      </span>
                      {staffGrades.length > 0 && (
                        <span className="text-[11px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                          {staffGrades.length} محدد
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        'المرحلة الابتدائية',
                        'الصف الأول الإعدادي',
                        'الصف الثاني الإعدادي',
                        'الصف الثالث الإعدادي',
                        'الصف الأول الثانوي',
                        'الصف الثاني الثانوي',
                        'الصف الثالث الثانوي',
                      ].map((g) => {
                        const selected = staffGrades.includes(g);
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() =>
                              setStaffGrades((prev) =>
                                prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              selected
                                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                            }`}
                          >
                            {selected ? '✓ ' : '+ '}
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
              <input
                type="text"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                placeholder="كلمة المرور (6 أحرف أو أرقام على الأقل)"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold"
              />
              <button
                type="submit"
                disabled={staffBusy}
                className={`w-full py-3 rounded-xl font-black text-sm text-white transition-all ${
                  staffBusy ? 'bg-slate-400 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
                }`}
              >
                {staffBusy ? '⏳ جاري الإنشاء على السيرفر...' : 'إنشاء الحساب على السيرفر ✅'}
              </button>
              {staffMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold border ${
                    staffMsgOk
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {staffMsg}
                </div>
              )}
            </form>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm space-y-3">
            <h3 className="text-lg font-black text-slate-900">📋 المعلمون والمساعدون الحاليون</h3>
            <p className="text-xs text-slate-500">بيانات الدخول لكل حساب موجود حالياً في المنظومة.</p>
            <div className="space-y-2.5">
              {allProfiles.filter((p) => p.role === 'teacher' || p.role === 'assistant').length === 0 && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 text-center">
                  مفيش معلمين أو مساعدين لسه — أضف أول حساب من الفورم اللي على الشمال.
                </div>
              )}
              {allProfiles
                .filter((p) => p.role === 'teacher' || p.role === 'assistant')
                .map((p) => (
                  <div key={p.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {p.avatar} {p.full_name}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                          p.role === 'teacher'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}
                      >
                        {p.role === 'teacher' ? 'معلم' : 'مساعد'}
                      </span>
                    </div>
                    <div className="text-slate-600">📧 {p.email}</div>
                    <div className="text-slate-600">📱 {p.phone || 'غير مسجل'}</div>
                    {p.role === 'teacher' && p.grade_level && <div className="text-slate-600">📚 {p.grade_level}</div>}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Payments & unlock codes (read-only monitoring) */}
      {activeTab === 'billing' && (
        <AdminCommerceMonitor data={monitor} loading={monitorLoading} profiles={allProfiles} onRefresh={refreshMonitor} />
      )}

      {/* TAB 4: Teacher Earnings Approval */}
      {activeTab === 'teachers' && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              💼 مستحقات وأرباح المعلمين
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              مراجعة الحصص المنفذة واعتماد صرف المستحقات المالية
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-bold">
                    <th className="pb-3">المعلم</th>
                    <th className="pb-3">بيان الحصة</th>
                    <th className="pb-3">المجموعة</th>
                    <th className="pb-3">المبلغ</th>
                    <th className="pb-3">الحالة</th>
                    <th className="pb-3">إجراء الصرف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allEarnings.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/50">
                      <td className="py-4 font-bold text-slate-900">{e.teacher_name}</td>
                      <td className="py-4 text-slate-700">{e.description}</td>
                      <td className="py-4 text-slate-500">{e.group_name}</td>
                      <td className="py-4 font-black text-purple-700">{e.amount} {e.currency}</td>
                      <td className="py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                            e.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : e.status === 'approved'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {e.status === 'paid' ? 'تم الصرف' : e.status === 'approved' ? 'معتمد' : 'معلق'}
                        </span>
                      </td>
                      <td className="py-4">
                        {e.status === 'pending' && (
                          <button
                            disabled={earningActionId === e.id}
                            onClick={async () => {
                              setEarningActionId(e.id);
                              await db.approveTeacherEarning(e.id);
                              setEarningActionId(null);
                            }}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs"
                          >
                            {earningActionId === e.id ? '⏳' : 'اعتماد'}
                          </button>
                        )}
                        {e.status === 'approved' && (
                          <button
                            disabled={earningActionId === e.id}
                            onClick={async () => {
                              setEarningActionId(e.id);
                              await db.payTeacherEarning(e.id);
                              setEarningActionId(null);
                            }}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-lg text-xs"
                          >
                            {earningActionId === e.id ? '⏳' : 'صرف وتحويل'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Complaints Desk */}
      {activeTab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm">
              <h3 className="text-lg font-black text-slate-900 mb-1">
                🎫 مكتب الشكاوى والاستفسارات المركزية
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                استقبال طلبات وملاحظات الطلاب وأولياء الأمور والرد الرسمي عليها
              </p>

              {complaintSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl mb-4">
                  {complaintSuccessMsg}
                </div>
              )}

              <div className="space-y-4">
                {allComplaints.map((c) => (
                  <div
                    key={c.id}
                    className="p-5 rounded-2xl border-2 border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <strong className="text-slate-900 text-sm">{c.submitter_name}</strong>
                        <span className="text-slate-400 mr-2">({c.category})</span>
                      </div>
                      <span
                        className={`px-3 py-0.5 rounded-full font-bold ${
                          c.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : c.status === 'in_progress'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {c.status === 'resolved' ? 'تم الحل والرد ✓' : c.status === 'in_progress' ? 'قيد المعالجة' : 'مفتوحة'}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm">{c.subject}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>

                    {c.admin_response ? (
                      <div className="p-3 bg-white border border-emerald-200 rounded-xl text-xs space-y-1">
                        <strong className="text-emerald-800">الرد الرسمي المعتمد:</strong>
                        <p className="text-slate-700">{c.admin_response}</p>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSelectedComplaintId(c.id)}
                        className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg"
                      >
                        الرد على الشكوى ✍️
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Response Form */}
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm h-fit">
            <h4 className="font-black text-slate-900 text-base mb-1">
              ✍️ نموذج الرد الإداري
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              سيصل الرد مباشرة لمقدم الشكوى في حسابه
            </p>

            <form onSubmit={handleResolveComplaint} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">اختر التذكرة:</label>
                <select
                  required
                  value={selectedComplaintId}
                  onChange={(e) => setSelectedComplaintId(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="">-- اختر شكوى للرد --</option>
                  {allComplaints.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.submitter_name} - {c.subject}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">تحديث الحالة:</label>
                <select
                  value={complaintStatus}
                  onChange={(e) => setComplaintStatus(e.target.value as typeof complaintStatus)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="resolved">تم الحل والرد (Resolved)</option>
                  <option value="in_progress">قيد المتابعة الفنية (In Progress)</option>
                  <option value="closed">إغلاق التذكرة (Closed)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">نص الرد الرسمي:</label>
                <textarea
                  required
                  rows={4}
                  value={adminResponseText}
                  onChange={(e) => setAdminResponseText(e.target.value)}
                  placeholder="اكتب الرد الرسمي والحل المتخذ..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold resize-y"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                اعتماد الرد وإشعار المستخدم
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: Automation & Backend API */}
      {activeTab === 'automation' && (
        <div className="space-y-6">
          {/* Active Workflows Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Workflow 1: Student Management */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-bold">
                  👨‍🎓
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook جاهز 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow – Student Management</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  كود: <code className="bg-slate-100 text-slate-700 px-1 rounded">SW-08</code> • إنشاء، تحديث، وبحث الطلاب والتسجيل
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-students
              </div>
              <button
                onClick={handleTestStudentWorkflow}
                disabled={testingWorkflow === 'students'}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'students' ? (
                  <span>جاري الفحص...</span>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>اختبار استعلام وبحث طالب</span>
                  </>
                )}
              </button>
            </div>

            {/* Workflow 2: Audit Logging */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl font-bold">
                  🛡️
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook جاهز 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow - Audit Logging</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  كود: <code className="bg-slate-100 text-slate-700 px-1 rounded">SW-06</code> • توثيق كافة الأحداث والعمليات في Supabase
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-audit
              </div>
              <button
                onClick={handleTestAuditWorkflow}
                disabled={testingWorkflow === 'audit'}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'audit' ? (
                  <span>جاري التسجيل...</span>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>اختبار تسجيل حدث تدقيق</span>
                  </>
                )}
              </button>
            </div>

            {/* Workflow 3: Auth & Authorization */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl font-bold">
                  🔐
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook جاهز 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow - Auth & Authorization</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  كود: <code className="bg-slate-100 text-slate-700 px-1 rounded">WF-03</code> • فحص التوكن ورتب المستخدمين وصلاحيات المجموعات
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-auth
              </div>
              <button
                onClick={handleTestAuthWorkflow}
                disabled={testingWorkflow === 'auth'}
                className="w-full py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'auth' ? (
                  <span>جاري الفحص...</span>
                ) : (
                  <>
                    <Shield className="w-3.5 h-3.5" />
                    <span>اختبار فحص الصلاحيات</span>
                  </>
                )}
              </button>
            </div>

            {/* Workflow 4: AI Agents Multi-Persona Hub */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold">
                  🤖
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook جاهز 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow – AI Agents Multi-Persona</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  دمج: <code className="bg-slate-100 text-slate-700 px-1 rounded">WF-10/11/12/13</code> • مساعد المعلم، الطالب، ولي الأمر، والسكرتير
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-agent-chat
              </div>
              <button
                onClick={handleTestAgentChatWorkflow}
                disabled={testingWorkflow === 'agent-chat'}
                className="w-full py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'agent-chat' ? (
                  <span>جاري المحادثة...</span>
                ) : (
                  <>
                    <Bot className="w-3.5 h-3.5" />
                    <span>اختبار استجابة المساعد الذكي</span>
                  </>
                )}
              </button>
            </div>

            {/* Workflow 5: Material Processing & RAG Hub */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center text-xl font-bold">
                  🧠
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook جاهز 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow – Material & RAG Hub</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  دمج: <code className="bg-slate-100 text-slate-700 px-1 rounded">WF-04/05/06</code> • تقسيم المذكرات والبحث الدلالي في المنهج
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-rag-search
              </div>
              <button
                onClick={handleTestRagWorkflow}
                disabled={testingWorkflow === 'rag'}
                className="w-full py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'rag' ? (
                  <span>جاري البحث...</span>
                ) : (
                  <>
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>اختبار البحث الدلالي في المنهج</span>
                  </>
                )}
              </button>
            </div>

            {/* Workflow 6: Exams & Assessment Hub */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-xl font-bold">
                  📝
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook جاهز 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow – Exams & Assessment</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  دمج: <code className="bg-slate-100 text-slate-700 px-1 rounded">WF-17/18/19</code> • توليد ونشر وتصحيح الامتحانات فورياً
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-exams
              </div>
              <button
                onClick={handleTestExamsHub}
                disabled={testingWorkflow === 'exams'}
                className="w-full py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'exams' ? (
                  <span>جاري الإرسال...</span>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>اختبار مسودة امتحان تفاعلي</span>
                  </>
                )}
              </button>
            </div>

            {/* Workflow 7: Notifications & Scheduled Reports */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl font-bold">
                  📢
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Webhook + مجدول 🟢
                </span>
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">EduFlow – Notifications & Reports</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  دمج: <code className="bg-slate-100 text-slate-700 px-1 rounded">WF-27/28/29</code> • تذكيرات يومية 08:00 وتقارير أسبوعية للآباء
                </p>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-600 font-mono break-all border border-slate-200">
                POST /webhook/eduflow-notifications
              </div>
              <button
                onClick={handleTestNotificationsHub}
                disabled={testingWorkflow === 'notify'}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {testingWorkflow === 'notify' ? (
                  <span>جاري الإرسال...</span>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5" />
                    <span>اختبار إرسال تنبيه فوري</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>⚙️ سجل أحداث خطوط الأتمتة والـ Webhooks المنفذة لحظياً</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  توثيق فوري لعمليات التكامل بين موقع EduFlow و workflows فريق العمل على Backend API
                </p>
              </div>

              <button
                onClick={handleSimulateWebhook}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>إطلاق تجربة Ping موحدة</span>
              </button>
            </div>

            <div className="space-y-3">
              {automationLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded text-[11px]">
                        {log.source.toUpperCase()}
                      </span>
                      <strong className="text-slate-900 text-sm">{log.trigger_name}</strong>
                    </div>
                    <p className="text-slate-600">{log.payload_summary}</p>
                  </div>

                  <div className="text-left shrink-0">
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-bold">
                      نجاح ✓
                    </span>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {new Date(log.timestamp).toLocaleTimeString('ar-EG')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
