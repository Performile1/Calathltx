import { AdminSignupSurvey } from './AdminSignupSurvey';
import { AdminShop } from './AdminShop';
import { StarterArticlesImport } from './StarterArticlesImport';
import { AdminMarketing } from './AdminMarketing';
import { ArticleSeoFields } from './ArticleSeoFields';
import { CmsImageUpload } from './CmsImageUpload';
import { AdminExercises } from './AdminExercises';
import { AdminCommunity } from './AdminCommunity';
import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  Pencil,
  Play,
  Plus,
  Search,
  ShoppingBag,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ADMIN_COPY } from '../data/adminI18n';
import { formatCurrency, useI18n } from '../i18n';
import {
  BLOG_COVER_OPTIONS,
  buildSiteMetrics,
  exportMembersAsCsv,
} from '../services/cmsStore';
import {
  ALL_INJURIES,
  AuditLogEntry,
  BillingSettings,
  BlogCategory,
  BlogPost,
  BlogStatus,
  Locale,
  MemberRecord,
  QaCheckItem,
  UserPlan,
} from '../types/calcomp';
import { AdminMemberProgressModal } from './AdminMemberProgressModal';
import { AdminPlaybookTab } from './AdminPlaybookTab';
import { AdminPricingCard } from './AdminPricingCard';
import { PricingConfig } from '../services/socialRewardsStore';

interface AdminDashboardProps {
  open: boolean;
  accountRecovery?: React.ReactNode;
  canEditExerciseMedia: boolean;
  postError: string;
  members: MemberRecord[];
  posts: BlogPost[];
  billingSettings: BillingSettings;
  pricing: PricingConfig;
  qaChecks: QaCheckItem[];
  auditLog: AuditLogEntry[];
  onClose: () => void;
  onUpdateBillingSettings: (settings: BillingSettings) => void;
  onUpdatePricing: (next: PricingConfig) => Promise<void>;
  onResetPricing: () => Promise<void>;
  onRunBillingCheck: () => number;
  onToggleSuspendMember: (memberId: string, reason?: string) => void;
  onMarkMemberPaid: (memberId: string) => void;
  onMarkMemberOverdue: (memberId: string) => void;
  onToggleMemberPlan: (memberId: string) => void;
  onAddMember: (name: string, email: string, plan: UserPlan) => void;
  onSavePost: (
    post: Omit<BlogPost, 'id'> & { id?: string }
  ) => Promise<boolean>;
  onDeletePost: (postId: string) => void;
  onTogglePostStatus: (postId: string) => void;
  onCycleQaStatus: (qaId: string) => void;
  onOpenDocs: () => void;
}

type AdminTab =
  'overview' | 'members' | 'blog' | 'playbook' | 'audit' | 'community' | 'exercises' | 'marketing' | 'shop' | 'survey';

const BLOG_CATEGORIES: BlogCategory[] = [
  'training',
  'technique',
  'injury',
  'story',
  'update',
  'nutrition',
  'sleep',
  'recovery',
];

function createEmptyPostDraft() {
  return {
    id: undefined as string | undefined,
    title: '',
    slug: '',
    category: 'training' as BlogCategory,
    status: 'published' as BlogStatus,
    locale: 'all' as Locale | 'all',
    author: 'calathltx editorial',
    authorCredentials: '',
    reviewedBy: '',
    reviewedAt: '',
    sourceUrl: '',
    relatedExerciseIds: [] as string[],
    date: new Date().toISOString().slice(0, 10),
    readMinutes: 4,
    excerpt: '',
    body: '',
    imageUrl: BLOG_COVER_OPTIONS[0].url,
    seoTitle: '', seoDescription: '', canonicalUrl: '', socialImageUrl: '', imageAlt: '', imageCaption: '', tags: '',
  };
}

export function AdminDashboard({
  open,
  accountRecovery,
  canEditExerciseMedia,
  postError,
  members,
  posts,
  billingSettings,
  pricing,
  qaChecks,
  auditLog,
  onClose,
  onUpdateBillingSettings,
  onUpdatePricing,
  onResetPricing,
  onRunBillingCheck,
  onToggleSuspendMember,
  onMarkMemberPaid,
  onMarkMemberOverdue,
  onToggleMemberPlan,
  onAddMember,
  onSavePost,
  onDeletePost,
  onTogglePostStatus,
  onCycleQaStatus,
  onOpenDocs,
}: AdminDashboardProps) {
  const { locale, t, formatDate } = useI18n();
  const copy = ADMIN_COPY[locale].admin;
  const blogCopy = ADMIN_COPY[locale].blog;

  const [exerciseDirty, setExerciseDirty] = useState(false);
  const [shopDirty, setShopDirty] = useState(false);
  const [surveyDirty,setSurveyDirty]=useState(false);
  const [tab, setTab] = useState<AdminTab>('community');
  const [memberSearch, setMemberSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'past_due' | 'suspended'
  >('all');
  const [billingFeedback, setBillingFeedback] = useState('');
  const [progressMember, setProgressMember] = useState<MemberRecord | null>(
    null
  );
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPlan, setNewMemberPlan] = useState<UserPlan>('pro');

  const [editingPost, setEditingPost] = useState(createEmptyPostDraft());
  const [showEditor, setShowEditor] = useState(false);
  const [articleUploading, setArticleUploading] = useState(false);
  const [cmsFeedback, setCmsFeedback] = useState('');

  const metrics = useMemo(() => buildSiteMetrics(members), [members]);

  const nonAdminMembers = useMemo(
    () => members.filter((m) => m.role === 'member'),
    [members]
  );

  const kpis = useMemo(() => {
    const activePro = nonAdminMembers.filter(
      (m) => m.plan === 'pro' && m.status === 'active'
    );
    const mrrEur = activePro.reduce(
      (sum, m) => sum + (m.monthlyValueEur || 9),
      0
    );
    const suspendedOrPastDue = nonAdminMembers.filter(
      (m) => m.status === 'suspended' || m.status === 'past_due'
    ).length;
    const publishedPosts = posts.filter((p) => p.status === 'published').length;
    return {
      totalMembers: nonAdminMembers.length,
      activePro: activePro.length,
      mrrEur,
      suspendedOrPastDue,
      publishedPosts,
    };
  }, [nonAdminMembers, posts]);

  const injuryDistribution = useMemo(() => {
    return ALL_INJURIES.map((injuryKey) => ({
      name: t.builder.injuries[injuryKey],
      count: members.filter((m) => m.injuries.includes(injuryKey)).length,
    }));
  }, [members, t.builder.injuries]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [members, memberSearch, statusFilter]);

  if (!open) return null;

  function handleRunBillingCheckClick() {
    const count = onRunBillingCheck();
    setBillingFeedback(
      count === 0
        ? copy.autoBilling.resultNone
        : copy.autoBilling.resultSuspended.replace('{count}', String(count))
    );
    window.setTimeout(() => setBillingFeedback(''), 5000);
  }

  function handleAddMemberSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemberEmail.includes('@')) return;
    onAddMember(
      newMemberName.trim() || newMemberEmail.split('@')[0],
      newMemberEmail.trim().toLowerCase(),
      newMemberPlan
    );
    setNewMemberName('');
    setNewMemberEmail('');
    setNewMemberPlan('pro');
    setShowAddMember(false);
  }

  function handleOpenNewPost() {
    if (articleUploading) return;
    setEditingPost(createEmptyPostDraft());
    setShowEditor(true);
    setCmsFeedback('');
  }

  function handleEditExistingPost(post: BlogPost) {
    if (articleUploading) return;
    setEditingPost({
      id: post.id,
      title: post.title,
      slug: post.slug,
      category: post.category,
      status: post.status,
      locale: post.locale,
      author: post.author,
      relatedExerciseIds: post.relatedExerciseIds || [],
      authorCredentials: post.authorCredentials || '',
      reviewedBy: post.reviewedBy || '',
      reviewedAt: post.reviewedAt || '',
      sourceUrl: post.sourceUrl || '',
      date: post.date,
      readMinutes: post.readMinutes,
      excerpt: post.excerpt,
      body: post.body,
      imageUrl: post.imageUrl,
      seoTitle: post.seoTitle ?? '', seoDescription: post.seoDescription ?? '', canonicalUrl: post.canonicalUrl ?? '', socialImageUrl: post.socialImageUrl ?? '', imageAlt: post.imageAlt ?? '', imageCaption: post.imageCaption ?? '', tags: post.tags ?? '',
    });
    setShowEditor(true);
    setCmsFeedback('');
  }

  async function handleSavePostSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPost.title.trim()) return;
    const slug =
      editingPost.slug.trim() ||
      editingPost.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    if (articleUploading) return;
    const saved = await onSavePost({
      ...editingPost,
      slug,
      readMinutes: Math.max(1, Number(editingPost.readMinutes) || 3),
    });
    if (!saved) return;
    setShowEditor(false);
    setCmsFeedback(copy.cms.savedNotice);
    window.setTimeout(() => setCmsFeedback(''), 4000);
  }

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'exercises',
      label: locale === 'sv' ? 'Övningar' : 'Exercises',
      icon: Play,
    },
    { id:'shop', label:locale === 'sv' ? 'Webbshop' : 'Shop', icon:ShoppingBag },
    {id:'survey',label:locale === 'sv'?'Registreringsenkät':'Signup survey',icon:ClipboardList},
    { id: 'marketing', label: 'Notifications & coupons', icon: FileText },
    { id: 'community', label: 'Growth & partners', icon: Activity },
    { id: 'overview', label: copy.tabs.overview, icon: BarChart3 },
    { id: 'members', label: copy.tabs.members, icon: Users },
    { id: 'blog', label: copy.tabs.blog, icon: BookOpen },
    { id: 'playbook', label: copy.tabs.playbook, icon: ClipboardList },
    { id: 'audit', label: copy.tabs.audit, icon: FileText },
  ];

  const mrrDisplay =
    locale === 'sv'
      ? formatCurrency(kpis.mrrEur * 11, 'SEK', locale)
      : formatCurrency(kpis.mrrEur, 'EUR', locale);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-cms-title"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Top Admin Header */}
      <header className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                id="admin-cms-title"
                className="font-display text-xl font-extrabold tracking-tight text-[var(--text-primary)]"
              >
                {copy.title}
              </h1>
              <span className="text-xs font-medium text-[var(--accent-primary)]">
                {copy.internalBadge}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {copy.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!(exerciseDirty || shopDirty || surveyDirty) || window.confirm(locale === 'sv' ? 'Lämna osparade ändringar?' : 'Leave unsaved changes?'))
                onClose();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>{copy.close}</span>
          </button>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-8">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (
                    item.id === tab ||
                    ((exerciseDirty || shopDirty || surveyDirty) && !window.confirm(locale === 'sv' ? 'Lämna osparade ändringar?' : 'Leave unsaved changes?'))
                  ) return;
                  setExerciseDirty(false);
                  setShopDirty(false);
                  setSurveyDirty(false);
                  setTab(item.id);
                }}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Scrollable Admin Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {accountRecovery}
          {/* OVERVIEW & ANALYTICS */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    {copy.kpis.totalMembers}
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                    {kpis.totalMembers}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    {copy.kpis.activePro}
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--accent-success)]">
                    {kpis.activePro}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    {copy.kpis.mrr}
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--accent-primary)]">
                    {mrrDisplay}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    {copy.kpis.suspendedPastDue}
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--accent-warning)]">
                    {kpis.suspendedOrPastDue}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    {copy.kpis.publishedPosts}
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                    {kpis.publishedPosts}
                  </p>
                </div>
              </div>

              {/* Auto-suspend quick card */}
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.autoBilling.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {copy.autoBilling.desc}
                  </p>
                  {billingFeedback && (
                    <p className="mt-2 text-xs font-semibold text-[var(--accent-success)]">
                      {billingFeedback}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleRunBillingCheckClick}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.autoBilling.runNowBtn}</span>
                </button>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <h3 className="mb-4 font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.charts.memberGrowth}
                  </h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={metrics}>
                        <CartesianGrid
                          stroke="var(--border-subtle)"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Area
                          type="monotone"
                          dataKey="totalMembers"
                          name={copy.charts.totalSeries}
                          stroke="#D96B43"
                          fill="#D96B43"
                          fillOpacity={0.18}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="activePro"
                          name={copy.charts.proSeries}
                          stroke="#2F855A"
                          fill="#2F855A"
                          fillOpacity={0.18}
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <h3 className="mb-4 font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.charts.revenueGrowth}
                  </h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={metrics}>
                        <CartesianGrid
                          stroke="var(--border-subtle)"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <YAxis
                          yAxisId="left"
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar
                          yAxisId="left"
                          dataKey="mrrEur"
                          name={copy.charts.mrrSeries}
                          fill="#D96B43"
                          radius={[4, 4, 0, 0]}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="churned"
                          name={copy.charts.churnSeries}
                          stroke="#E09F3E"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <h3 className="mb-4 font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.charts.avgWorkouts}
                  </h3>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={metrics}>
                        <CartesianGrid
                          stroke="var(--border-subtle)"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <YAxis
                          domain={[0, 6]}
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="avgWorkoutsPerMember"
                          name={copy.charts.workoutsSeries}
                          stroke="#2F855A"
                          strokeWidth={2.5}
                          dot={{ r: 3.5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <h3 className="mb-4 font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.charts.injurySplit}
                  </h3>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={injuryDistribution} layout="vertical">
                        <CartesianGrid
                          stroke="var(--border-subtle)"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={105}
                          tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="count"
                          fill="#E09F3E"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MEMBERS REGISTRY */}
          {tab === 'members' && (
            <div className="space-y-5">
              {/* Auto-suspension policy controls */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {copy.autoBilling.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {copy.autoBilling.desc}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={billingSettings.autoSuspendEnabled}
                        onChange={(e) =>
                          onUpdateBillingSettings({
                            ...billingSettings,
                            autoSuspendEnabled: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[var(--accent-primary)]"
                      />
                      <span>{copy.autoBilling.enabledLabel}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span>{copy.autoBilling.graceDaysLabel}</span>
                      <select
                        value={billingSettings.graceDays}
                        onChange={(e) =>
                          onUpdateBillingSettings({
                            ...billingSettings,
                            graceDays: Number(e.target.value),
                          })
                        }
                        className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        {[0, 3, 7, 14].map((days) => (
                          <option key={days} value={days}>
                            {days}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={handleRunBillingCheckClick}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.autoBilling.runNowBtn}</span>
                    </button>
                  </div>
                </div>
                {billingFeedback && (
                  <p className="mt-3 text-xs font-semibold text-[var(--accent-success)]">
                    {billingFeedback}
                  </p>
                )}
              </div>

              {/* Editable Membership Pricing (USD) */}
              <AdminPricingCard
                pricing={pricing}
                onSave={onUpdatePricing}
                onReset={onResetPricing}
              />

              {/* Search & Filter Toolbar */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder={copy.members.searchPlaceholder}
                      className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  {(
                    [
                      ['all', copy.members.allFilter],
                      ['active', copy.members.activeFilter],
                      ['past_due', copy.members.pastDueFilter],
                      ['suspended', copy.members.suspendedFilter],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                        statusFilter === val
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportMembersAsCsv(filteredMembers)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.members.exportCsv}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddMember((p) => !p)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.members.addMember}</span>
                  </button>
                </div>
              </div>

              {showAddMember && (
                <form
                  onSubmit={handleAddMemberSubmit}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-4 sm:items-end"
                >
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      {copy.members.nameLabel}
                    </span>
                    <input
                      type="text"
                      required
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      {copy.members.emailLabel}
                    </span>
                    <input
                      type="email"
                      required
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      {copy.members.planLabel}
                    </span>
                    <select
                      value={newMemberPlan}
                      onChange={(e) =>
                        setNewMemberPlan(e.target.value as UserPlan)
                      }
                      className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                    >
                      <option value="pro">Pro</option>
                      <option value="basic">Basic</option>
                    </select>
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 min-h-[40px] rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white cursor-pointer"
                    >
                      {copy.members.saveBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddMember(false)}
                      className="min-h-[40px] rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      {copy.members.cancelBtn}
                    </button>
                  </div>
                </form>
              )}

              {/* Member Registry Table */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">
                        {copy.members.colMember}
                      </th>
                      <th className="px-3 py-3 font-semibold">
                        {copy.members.colPlan}
                      </th>
                      <th className="px-3 py-3 font-semibold">
                        {copy.members.colStatus}
                      </th>
                      <th className="px-3 py-3 font-semibold">
                        {copy.members.colBilling}
                      </th>
                      <th className="px-3 py-3 font-semibold">
                        {copy.members.colWorkouts}
                      </th>
                      <th className="px-3 py-3 font-semibold">
                        {copy.members.colNextBill}
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">
                        {copy.members.colActions}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-[var(--bg-subtle)]/35">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[var(--text-primary)]">
                            {m.displayName}
                            {m.role === 'admin' && (
                              <span className="ml-1.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                                (Admin)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {m.email}
                          </div>
                          {m.suspendedReason && m.status === 'suspended' && (
                            <div className="mt-0.5 text-[11px] text-[var(--accent-warning)]">
                              {m.suspendedReason}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 font-semibold uppercase text-[var(--text-primary)]">
                          {m.plan}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`font-semibold ${
                              m.status === 'active'
                                ? 'text-[var(--accent-success)]'
                                : 'text-[var(--accent-warning)]'
                            }`}
                          >
                            {m.status === 'active'
                              ? copy.members.activeFilter
                              : m.status === 'past_due'
                                ? copy.members.pastDueFilter
                                : copy.members.suspendedFilter}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono-num text-[var(--text-secondary)]">
                          {m.billingStatus}
                        </td>
                        <td className="px-3 py-3 font-mono-num text-[var(--text-primary)]">
                          {m.totalWorkouts}
                        </td>
                        <td className="px-3 py-3 font-mono-num text-[var(--text-secondary)]">
                          {m.nextBillingDate
                            ? formatDate(m.nextBillingDate)
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setProgressMember(m)}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                              <Activity
                                className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                                aria-hidden="true"
                              />
                              <span>{copy.members.btnProgress}</span>
                            </button>
                            {m.role !== 'admin' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onToggleMemberPlan(m.id)}
                                  className="inline-flex h-8 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  {copy.members.btnTogglePlan}
                                </button>
                                {m.plan === 'pro' &&
                                  (m.billingStatus === 'overdue' ||
                                  m.billingStatus === 'failed' ||
                                  m.status === 'suspended' ? (
                                    <button
                                      type="button"
                                      onClick={() => onMarkMemberPaid(m.id)}
                                      className="inline-flex h-8 items-center rounded-md border border-[var(--accent-success)]/40 bg-[var(--accent-success)]/10 px-2 text-[11px] font-semibold text-[var(--accent-success)] cursor-pointer"
                                    >
                                      {copy.members.btnMarkPaid}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onMarkMemberOverdue(m.id)}
                                      className="inline-flex h-8 items-center rounded-md border border-[var(--accent-warning)]/40 bg-[var(--accent-warning)]/10 px-2 text-[11px] font-semibold text-[var(--accent-warning)] cursor-pointer"
                                    >
                                      {copy.members.btnMarkOverdue}
                                    </button>
                                  ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleSuspendMember(
                                      m.id,
                                      m.status === 'suspended'
                                        ? undefined
                                        : copy.members.manualSuspendReason
                                    )
                                  }
                                  className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-semibold cursor-pointer ${
                                    m.status === 'suspended'
                                      ? 'bg-[var(--accent-success)] text-white'
                                      : 'border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                                  }`}
                                >
                                  {m.status === 'suspended' ? (
                                    <>
                                      <ShieldCheck
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>{copy.members.btnReactivate}</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShieldAlert
                                        className="h-3.5 w-3.5 text-[var(--accent-warning)]"
                                        aria-hidden="true"
                                      />
                                      <span>{copy.members.btnSuspend}</span>
                                    </>
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BLOG & CMS */}
          {tab !== 'community' && tab !== 'exercises' && (
            <p className="experience-card text-sm">
              Legacy member and revenue charts are device-local demonstrations,
              not live business metrics. Articles publish to shared Firestore;
              use Growth & partners for live reward and challenge counters.
            </p>
          )}
          {tab === 'exercises' && (
            <AdminExercises
              canEdit={canEditExerciseMedia}
              onDirtyChange={setExerciseDirty}
            />
          )}
          {tab === 'community' && <AdminCommunity />}
          {tab === 'marketing' && <AdminMarketing />}
          {tab === 'shop' && <AdminShop onDirtyChange={setShopDirty} />}
          {tab === 'survey' && <AdminSignupSurvey onDirtyChange={setSurveyDirty} />}
          {postError && (
            <p role="alert" className="experience-card">
              {postError}
            </p>
          )}
          {tab === 'blog' && (
            <div className="space-y-5">
              <StarterArticlesImport />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {copy.cms.allPosts} ({posts.length})
                  </h2>
                  {cmsFeedback && (
                    <p className="mt-1 text-xs font-semibold text-[var(--accent-success)]">
                      {cmsFeedback}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleOpenNewPost}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.cms.newPost}</span>
                </button>
              </div>

              {showEditor && (
                <form
                  onSubmit={handleSavePostSubmit}
                  className="space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
                >
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {editingPost.id ? copy.cms.editPost : copy.cms.newPost}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="block sm:col-span-2">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {copy.cms.titleLabel}
                      </span>
                      <input
                        type="text"
                        required
                        value={editingPost.title}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            title: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {copy.cms.categoryLabel}
                      </span>
                      <select
                        value={editingPost.category}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            category: e.target.value as BlogCategory,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      >
                        {BLOG_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {blogCopy.categories[cat]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {copy.cms.localeLabel}
                      </span>
                      <select
                        value={editingPost.locale}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            locale: e.target.value as Locale | 'all',
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      >
                        <option value="all">{copy.cms.allLocales}</option>
                        <option value="en">EN</option>
                        <option value="sv">SV</option>
                        <option value="fr">FR</option>
                        <option value="de">DE</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {copy.cms.authorLabel}
                      </span>
                      <input
                        type="text"
                        value={editingPost.author}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            author: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {copy.cms.readMinLabel}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={editingPost.readMinutes}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            readMinutes: Number(e.target.value),
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      />
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        'authorCredentials',
                        'reviewedBy',
                        'reviewedAt',
                        'sourceUrl',
                      ] as const
                    ).map((key) => (
                      <label key={key} className="block text-xs">
                        {
                          {
                            authorCredentials: 'Author credentials',
                            reviewedBy:
                              'Reviewer and credentials (blank if unreviewed)',
                            reviewedAt: 'Review date',
                            sourceUrl: 'Source URL (HTTPS)',
                          }[key]
                        }
                        <input
                          className="experience-input"
                          maxLength={key === 'sourceUrl' ? 2000 : 200}
                          type={
                            key === 'reviewedAt'
                              ? 'date'
                              : key === 'sourceUrl'
                                ? 'url'
                                : 'text'
                          }
                          value={editingPost[key]}
                          onChange={(e) =>
                            setEditingPost((p) => ({
                              ...p,
                              [key]: e.target.value,
                            }))
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        {copy.cms.coverLabel}
                      </span>
                      <select
                        value={editingPost.imageUrl}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            imageUrl: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      >
                        {!BLOG_COVER_OPTIONS.some((o) => o.url === editingPost.imageUrl) && <option value={editingPost.imageUrl}>Custom / uploaded image</option>}
                        {BLOG_COVER_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.url}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Status
                      </span>
                      <select
                        value={editingPost.status}
                        onChange={(e) =>
                          setEditingPost((p) => ({
                            ...p,
                            status: e.target.value as BlogStatus,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      >
                        <option value="published">{copy.cms.published}</option>
                        <option value="draft">{copy.cms.draft}</option>
                      </select>
                    </label>
                  </div>

                  <CmsImageUpload onBusy={setArticleUploading} onUploaded={(url) => setEditingPost((p) => ({ ...p, imageUrl: url }))} label="Upload article cover" />
                  <ArticleSeoFields value={editingPost} onChange={(key, value) => setEditingPost((p) => ({ ...p, [key]: value }))} />
                  {editingPost.imageUrl && <img src={editingPost.imageUrl} alt={editingPost.imageAlt || editingPost.title} className="max-h-48 rounded-xl object-contain" />}
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      {copy.cms.excerptLabel}
                    </span>
                    <textarea
                      required
                      rows={2}
                      value={editingPost.excerpt}
                      onChange={(e) =>
                        setEditingPost((p) => ({
                          ...p,
                          excerpt: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      {copy.cms.bodyLabel}
                    </span>
                    <textarea
                      required
                      rows={7}
                      value={editingPost.body}
                      onChange={(e) =>
                        setEditingPost((p) => ({ ...p, body: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]"
                    />
                    <span className="mt-1 block text-[11px] text-[var(--text-muted)]">
                      {copy.cms.bodyHint}
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                    >
                      {articleUploading ? 'Uploading…' : copy.cms.savePost}
                    </button>
                    <button
                      type="button"
                      onClick={() => { if (!articleUploading) setShowEditor(false); }}
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      {copy.cms.cancel}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="h-16 w-20 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className={`font-semibold ${
                              post.status === 'published'
                                ? 'text-[var(--accent-success)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {post.status === 'published'
                              ? copy.cms.published
                              : copy.cms.draft}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--text-muted)]">
                            {blogCopy.categories[post.category]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="uppercase text-[var(--text-muted)]">
                            {post.locale}
                          </span>
                        </div>
                        <h3 className="mt-1 truncate text-sm font-bold text-[var(--text-primary)]">
                          {post.title}
                        </h3>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                          {post.excerpt}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        onClick={() => onTogglePostStatus(post.id)}
                        className="inline-flex h-8 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        {post.status === 'published'
                          ? copy.cms.unpublishBtn
                          : copy.cms.publishBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditExistingPost(post)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>{copy.cms.editBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        aria-label={copy.cms.deleteBtn}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--accent-warning)]/40 px-2.5 text-[11px] font-semibold text-[var(--accent-warning)] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>{copy.cms.deleteBtn}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* INTERNAL PLAYBOOK */}
          {tab === 'playbook' && (
            <AdminPlaybookTab
              items={qaChecks}
              onCycleStatus={onCycleQaStatus}
            />
          )}

          {/* BILLING & AUDIT LOG */}
          {tab === 'audit' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {copy.audit.heading}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {copy.audit.sub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenDocs}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  {copy.audit.openWebhookDocs}
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {auditLog.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[var(--text-secondary)]">
                    {copy.audit.empty}
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {auditLog.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm text-[var(--text-primary)]">
                            {entry.message}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {entry.actor} · {entry.type}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono-num text-[11px] text-[var(--text-muted)]">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <AdminMemberProgressModal
        member={progressMember}
        onClose={() => setProgressMember(null)}
      />
    </div>
  );
}
