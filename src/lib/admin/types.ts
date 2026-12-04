export type AdminRole = "superadmin" | "admin" | "editor";

export type AdminPermission =
  | "dashboard.view"
  | "users.view"
  | "users.manage"
  | "signatures.manage"
  | "teams.manage"
  | "integrations.manage"
  | "content.manage"
  | "logs.view"
  | "settings.manage"
  | "inbox.manage"
  | "notifications.view"
  | "notifications.send"
  | "admins.manage";

export interface AdminPreferences {
  emailDigest: boolean;
  notifySignups: boolean;
  notifyContact: boolean;
  notifyAccountDeletions: boolean;
  defaultListSize: 10 | 20 | 50 | 100;
}

export interface AdminMe {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  avatarUrl: string | null;
  role: AdminRole;
  permissions: AdminPermission[];
  preferences: AdminPreferences;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paged<T> {
  items: T[];
  pagination: Pagination;
}

export interface UserRef {
  id: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  companyName: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  isVerified: boolean;
  plan: "free" | "pro";
  proTrialUntil: string | null;
  referralCount: number;
  signatureCount: number;
  lastActiveAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUserDetail extends AdminUserSummary {
  referralCode: string | null;
  onboardingSeenAt: string | null;
  hasPassword: boolean;
  loginMethods: string[];
  signatures: { id: string; name: string; templateId: string; createdAt: string; updatedAt: string }[];
  team: { id: string; name: string; kind: string; templateId: string; memberLimit: number; memberCount: number; createdAt: string } | null;
  connections: { id: string; provider: string; accountEmail: string; lastPushedAt: string | null; createdAt: string }[];
  workspace: { domain: string; adminEmail: string; dnsVerifiedAt: string | null; lastPushedAt: string | null; createdAt: string } | null;
  sessions: {
    id: string;
    deviceName: string | null;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    expiresAt: string;
    revokedAt: string | null;
    isActive: boolean;
  }[];
  activeSessionCount: number;
  history: AuditLogEntry[];
}

export type UserAction = "suspend" | "activate" | "verify-email" | "grant-pro" | "revoke-pro" | "revoke-sessions";

export interface DashboardStats {
  overview: {
    totalUsers: number;
    activeUsers30d: number;
    activeUsers7d: number;
    newUsers7d: number;
    newUsersPrev7d: number;
    verifiedUsers: number;
    suspendedUsers: number;
    proUsers: number;
    freeUsers: number;
    totalSignatures: number;
    newSignatures7d: number;
    totalTeams: number;
    teamMembers: number;
    gmailConnections: number;
    zohoConnections: number;
    workspaceDomains: number;
    publishedPosts: number;
    draftPosts: number;
    scheduledPosts: number;
    unreadInbox: number;
  };
  charts: {
    userGrowth: { date: string; count: number }[];
    signatureGrowth: { date: string; count: number }[];
    planDistribution: { name: string; value: number }[];
    integrationAdoption: { name: string; count: number }[];
    topTemplates: { templateId: string; count: number }[];
  };
  recentUsers: AdminUserSummary[];
  recentAdminActivity: AuditLogEntry[];
}

export interface AdminSignature {
  id: string;
  name: string;
  templateId: string;
  createdAt: string;
  updatedAt: string;
  user: UserRef;
  data?: Record<string, unknown>;
  templateVersion?: number;
}

export interface AdminTeam {
  id: string;
  name: string;
  kind: string;
  templateId: string;
  memberLimit: number;
  memberCount: number;
  acceptedCount: number;
  createdAt: string;
  updatedAt: string;
  owner: UserRef;
}

export interface AdminTeamDetail extends Omit<AdminTeam, "memberCount" | "acceptedCount"> {
  members: {
    id: string;
    name: string;
    email: string;
    jobTitle: string;
    status: string;
    sentAt: string | null;
    acceptedAt: string | null;
    sendCount: number;
    createdAt: string;
  }[];
}

export interface AdminConnection {
  id: string;
  provider: string;
  accountEmail: string;
  lastPushedAt: string | null;
  createdAt: string;
  user: UserRef;
}

export interface AdminWorkspace {
  domain: string;
  adminEmail: string;
  dnsVerifiedAt: string | null;
  lastPushedAt: string | null;
  createdAt: string;
  ownerId: string | null;
  ownerEmail: string | null;
}

export type BlogStatus = "draft" | "published" | "scheduled";

export interface AdminBlogPost {
  id: string;
  title: string;
  slug: string;
  description: string;
  content?: string;
  category: string;
  tags: string[];
  featuredImage: string | null;
  thumbnail: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  authorName: string;
  authorRole: string | null;
  status: BlogStatus;
  effectiveStatus: BlogStatus;
  isLive: boolean;
  readingTime: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface BlogInput {
  title: string;
  slug: string;
  description?: string;
  content: string;
  category?: string;
  tags?: string[];
  featuredImage?: string | null;
  thumbnail?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  authorName?: string;
  authorRole?: string | null;
  status?: BlogStatus;
  scheduledAt?: string | null;
  publishedAt?: string | null;
}

export interface TemplateEntryConfig {
  baseTemplateId?: string;
  tag?: string;
  isPopular?: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  defaults?: {
    themeColor?: string;
    fontFamily?: string;
    socialIconsStyle?: "filled" | "outline" | "circle" | "minimal";
    fullName?: string;
    jobTitle?: string;
    companyName?: string;
    tagline?: string;
  };
}

export interface AdminTemplateEntry {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  thumbnail: string | null;
  config: TemplateEntryConfig;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type PageSection =
  | { id: string; type: "heading"; text: string; level: "h2" | "h3" }
  | { id: string; type: "text"; content: string }
  | { id: string; type: "image"; url: string; alt: string; caption: string }
  | { id: string; type: "cta"; title: string; text: string; buttonLabel: string; buttonUrl: string }
  | { id: string; type: "faq"; items: { question: string; answer: string }[] };

export interface AdminPage {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  sections: PageSection[];
  isPublished: boolean;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId?: string;
  actorEmail: string;
  action: string;
  targetType?: string;
  targetId?: string | null;
  metadata: Record<string, unknown> | null;
  ip?: string | null;
  createdAt: string;
}

export interface PlatformActivity {
  type: "user.signup" | "signature.create" | "team.create" | "integration.connect" | "contact.submit";
  targetId: string;
  userId: string | null;
  userEmail: string | null;
  detail: string | null;
  createdAt: string;
}

export type Severity = "info" | "warning" | "critical";

export interface AdminNotification {
  id: string;
  type: string;
  severity: Severity;
  title: string;
  message: string;
  link: string | null;
  createdAt: string;
  isRead: boolean;
  isSystem?: boolean;
}

export interface NotificationsResponse extends Paged<AdminNotification> {
  unreadCount: number;
  alerts: AdminNotification[];
  inboxUnread: number;
}

export type UserNotificationTone = "info" | "success" | "warning" | "critical";
export type UserNotificationAudience = "all" | "pro" | "free" | "user";

export interface SentUserNotification {
  id: string;
  title: string;
  message: string;
  link: string | null;
  linkLabel: string | null;
  tone: UserNotificationTone;
  audience: UserNotificationAudience;
  userId: string | null;
  recipientEmail: string | null;
  recipientCount: number;
  readCount: number;
  sentBy: string;
  expiresAt: string | null;
  createdAt: string;
}

export interface SendUserNotificationInput {
  title: string;
  message: string;
  link?: string | null;
  linkLabel?: string | null;
  tone: UserNotificationTone;
  audience: UserNotificationAudience;
  userEmail?: string;
  expiresInDays?: 7 | 30 | 90 | null;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  about: string | null;
  emailClient: string | null;
  message: string;
  status: "new" | "in_progress" | "resolved";
  handledBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SettingType = "boolean" | "number" | "announcement" | "list";

export interface SystemSetting<T = unknown> {
  key: string;
  group: string;
  label: string;
  description: string;
  type: SettingType;
  value: T;
  defaultValue: T;
  isDefault: boolean;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface AdminMember {
  email: string;
  role: AdminRole;
  source: "env" | "panel";
  addedBy: string | null;
  createdAt: string | null;
  user: { id: string; email: string; firstName: string; lastName: string | null; avatarUrl: string | null } | null;
}
