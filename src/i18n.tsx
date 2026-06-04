import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "en" | "zh-CN";
type MessageKey = string;

const messages: Record<Locale, Record<MessageKey, string>> = {
  en: {
    "app.name": "DraftTrace",
    "app.tagline": "Writing process evidence, reviewed with care.",
    "nav.assignments": "Assignments",
    "nav.live": "Live Monitor",
    "nav.reports": "Reports",
    "nav.samples": "Sample Reports",
    "nav.help": "Help",
    "nav.studentAssignments": "My Assignments",
    "nav.adminPolicy": "Policy",
    "nav.audit": "Audit",
    "nav.analytics": "Analytics",
    "nav.settings": "Settings",
    "auth.signIn": "Sign in",
    "auth.password": "Password",
    "auth.passwordless": "Email code",
    "auth.email": "Email",
    "auth.continue": "Continue",
    "auth.ssoUnavailable": "Institution SSO is not configured yet.",
    "auth.signOut": "Sign out",
    "common.create": "Create",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.submit": "Submit",
    "common.download": "Download",
    "common.copy": "Copy",
    "common.filter": "Filter",
    "common.search": "Search",
    "common.status": "Status",
    "common.open": "Open",
    "common.close": "Close",
    "common.ready": "Ready",
    "common.processing": "Processing",
    "common.none": "None",
    "home.heroTitle": "DraftTrace",
    "home.heroBody":
      "A calm workspace for assigning, writing, and reviewing how drafts came together without pretending evidence is a verdict.",
    "home.studentEntry": "Student entry",
    "home.educatorEntry": "Educator entry",
    "home.adminEntry": "Admin entry",
    "educator.assignmentStudio": "Assignment Studio",
    "educator.assignmentList": "Assignment List",
    "educator.classQueue": "Class Queue",
    "educator.liveMonitor": "Live Monitor",
    "student.workspace": "Writing Workspace",
    "student.transparency": "Session transparency",
    "student.reflection": "Reflection check-in",
    "student.toolDisclosure": "Tool-use disclosure",
    "review.workspace": "Review Workspace",
    "review.signals": "Review signals",
    "review.guidance": "Signals are review prompts, not verdicts.",
    "review.notes": "Reviewer notes",
    "review.export": "Export",
    "review.timeline": "Timeline",
    "admin.policy": "Policy configuration",
    "admin.retention": "Retention controls",
    "admin.roles": "Role management",
    "settings.language": "Language",
    "settings.highContrast": "High contrast",
    "settings.reducedMotion": "Reduced motion",
    "settings.accessibility": "Accessibility",
    "editor.autosaved": "Autosaved",
    "editor.saving": "Saving",
    "editor.offline": "Reconnecting",
    "editor.outline": "Outline",
    "editor.readingWidth": "Reading width",
    "educator.manageAssignments": "Manage writing assignments",
    "educator.manageAssignmentsBody": "Class-oriented navigation with direct visibility into received, unreceived, active, and review counts.",
    "educator.newAssignment": "New assignment",
    "educator.noAssignments": "No assignments yet",
    "educator.noAssignmentsBody": "The backend is connected, but this institution does not have any assignments yet. Create one to seed real data.",
    "educator.assignmentDetail": "Assignment detail",
    "educator.distribution": "Distribution",
    "educator.copyAssignmentLink": "Copy assignment link",
    "educator.copied": "Copied",
    "educator.noActiveSessions": "No active sessions",
    "educator.noActiveSessionsBody": "When students open a writing workspace, their active writing session will appear here.",
    "student.assignmentNav": "Assignment-oriented navigation",
    "student.myAssignmentsBody": "New, in-progress, submitted, and reopened work share one state-aware layout.",
    "student.noAssignedWork": "No assigned work yet",
    "student.noAssignedWorkBody": "The backend is connected, but this student has not received any assignments yet.",
    "student.enterWorkspace": "Enter writing workspace",
    "student.viewHistory": "View writing history",
    "student.downloadPaper": "Download paper",
    "student.sessionTransparencyBody": "DraftTrace captures edits, paste/cut events, autosaves, focus changes, check-ins, and submission locks inside this writing workspace. It does not capture device-wide activity, webcam, microphone, or private passwords.",
    "student.submissionReceived": "Submission received",
    "student.saveReflection": "Save reflection",
    "admin.oversight": "Admin oversight",
    "admin.policyBody": "Institution settings are contract-shaped and default to 365-day retention.",
    "admin.saved": "Saved",
    "admin.defaultLocale": "Default locale",
    "admin.defaultAiPolicy": "Default AI-use policy",
    "admin.retentionDays": "Retention days",
    "admin.studentReflectionEnabled": "Student reflection prompts enabled",
    "admin.savePolicy": "Save policy",
    "settings.title": "Accessibility and preferences",
    "settings.highContrastMode": "High contrast mode",
    "settings.reducedMotionMode": "Reduced motion"
  },
  "zh-CN": {
    "app.name": "DraftTrace",
    "app.tagline": "以审慎方式呈现写作过程证据。",
    "nav.assignments": "作业",
    "nav.live": "实时监看",
    "nav.reports": "报告",
    "nav.samples": "示例报告",
    "nav.help": "帮助",
    "nav.studentAssignments": "我的作业",
    "nav.adminPolicy": "政策",
    "nav.audit": "审计",
    "nav.analytics": "分析",
    "nav.settings": "设置",
    "auth.signIn": "登录",
    "auth.password": "密码",
    "auth.passwordless": "邮箱验证码",
    "auth.email": "邮箱",
    "auth.continue": "继续",
    "auth.ssoUnavailable": "机构单点登录尚未配置。",
    "auth.signOut": "退出登录",
    "common.create": "创建",
    "common.cancel": "取消",
    "common.save": "保存",
    "common.submit": "提交",
    "common.download": "下载",
    "common.copy": "复制",
    "common.filter": "筛选",
    "common.search": "搜索",
    "common.status": "状态",
    "common.open": "打开",
    "common.close": "关闭",
    "common.ready": "就绪",
    "common.processing": "处理中",
    "common.none": "无",
    "home.heroTitle": "DraftTrace",
    "home.heroBody": "面向作业布置、学生写作和过程证据审阅的安静工作区，不把证据误当成裁决。",
    "home.studentEntry": "学生入口",
    "home.educatorEntry": "教师入口",
    "home.adminEntry": "管理员入口",
    "educator.assignmentStudio": "作业工作台",
    "educator.assignmentList": "作业列表",
    "educator.classQueue": "班级队列",
    "educator.liveMonitor": "实时监看",
    "student.workspace": "写作空间",
    "student.transparency": "会话透明说明",
    "student.reflection": "反思记录",
    "student.toolDisclosure": "工具使用说明",
    "review.workspace": "审阅工作区",
    "review.signals": "审阅信号",
    "review.guidance": "信号是审阅提示，不是结论。",
    "review.notes": "审阅备注",
    "review.export": "导出",
    "review.timeline": "时间线",
    "admin.policy": "政策配置",
    "admin.retention": "留存控制",
    "admin.roles": "角色管理",
    "settings.language": "语言",
    "settings.highContrast": "高对比度",
    "settings.reducedMotion": "减少动画",
    "settings.accessibility": "无障碍",
    "editor.autosaved": "已自动保存",
    "editor.saving": "保存中",
    "editor.offline": "正在重连",
    "editor.outline": "大纲",
    "editor.readingWidth": "阅读宽度",
    "educator.manageAssignments": "管理写作作业",
    "educator.manageAssignmentsBody": "按班级组织导航，并直接显示已提交、未提交、活跃会话和待审数量。",
    "educator.newAssignment": "新建作业",
    "educator.noAssignments": "暂无作业",
    "educator.noAssignmentsBody": "后端已连接，但当前机构还没有作业。创建一个作业即可开始使用真实数据。",
    "educator.assignmentDetail": "作业详情",
    "educator.distribution": "分发",
    "educator.copyAssignmentLink": "复制作业链接",
    "educator.copied": "已复制",
    "educator.noActiveSessions": "暂无活跃会话",
    "educator.noActiveSessionsBody": "学生打开写作工作区后，活跃写作会话会显示在这里。",
    "student.assignmentNav": "按作业导航",
    "student.myAssignmentsBody": "新作业、进行中、已提交和重开作业共用同一套状态化布局。",
    "student.noAssignedWork": "暂无分配的作业",
    "student.noAssignedWorkBody": "后端已连接，但该学生还没有收到任何作业。",
    "student.enterWorkspace": "进入写作工作区",
    "student.viewHistory": "查看写作历史",
    "student.downloadPaper": "下载文章",
    "student.sessionTransparencyBody": "DraftTrace 会在本写作工作区内记录编辑、粘贴/剪切、自动保存、焦点变化、检查点和提交锁定。它不会记录设备范围活动、摄像头、麦克风或私人密码。",
    "student.submissionReceived": "提交已收到",
    "student.saveReflection": "保存反思",
    "admin.oversight": "管理监督",
    "admin.policyBody": "机构设置遵循 API 合同结构，默认保留期限为 365 天。",
    "admin.saved": "已保存",
    "admin.defaultLocale": "默认语言",
    "admin.defaultAiPolicy": "默认 AI 使用政策",
    "admin.retentionDays": "保留天数",
    "admin.studentReflectionEnabled": "启用学生反思提示",
    "admin.savePolicy": "保存政策",
    "settings.title": "无障碍与偏好设置",
    "settings.highContrastMode": "高对比度模式",
    "settings.reducedMotionMode": "减少动画"
  }
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const stored = localStorage.getItem("drafttrace.locale");
    return stored === "zh-CN" ? "zh-CN" : "en";
  });

  useEffect(() => {
    localStorage.setItem("drafttrace.locale", locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    return {
      locale,
      setLocale: setLocaleState,
      t: (key) => messages[locale][key] ?? messages.en[key] ?? key
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}

export function getMessage(locale: Locale, key: MessageKey): string {
  return messages[locale][key] ?? messages.en[key] ?? key;
}
