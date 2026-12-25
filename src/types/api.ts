export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors?: string[] | null;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type GenderType = 0 | 1 | 2;
export type AssignmentType = 0 | 1;
export type JobActionStatus = 0 | 1 | 2;
export type ForumStatus = 0 | 1 | 2;
export type PaymentStatus = 0 | 1 | 2;
export type PaymentProvider = 0 | 1 | 2;

export interface UserProfile {
  id: string;
  name: string;
  surname: string;
  email: string;
  phoneNumber: string;
  phoneNumberConfirmed: boolean;
  gender: GenderType;
  isPremium: boolean;
  premiumExpiresAtUtc: string | null;
  roles: string[];
  createdAtUtc: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
  user: UserProfile;
}

// --- Lookups ---
export interface LookupItem {
  id: number;
  name: string;
}

export interface CountyLookup {
  id: number;
  cityId: number;
  name: string;
}

export interface SubInstitutionLookup {
  id: number;
  parentInstitutionId: number;
  name: string;
}

export interface InstitutionLookup {
  id: number;
  subInstitutionId: number;
  cityId: number;
  countyId: number | null;
  name: string;
}

export interface PersonelTypeLookup {
  id: number;
  description: string;
  personelTypeCode: number;
}

export interface TitleLookup {
  id: number;
  subInstitutionId: number | null;
  personelTypeCode: number;
  name: string;
}

export interface TitleDetailLookup {
  id: number;
  titleId: number;
  name: string;
}

// --- Admin Lookups CRUD DTOs ---
export interface AdminSubInstitution {
  id: number;
  parentInstitutionId: number;
  parentInstitutionName: string;
  name: string;
}

export interface AdminInstitution {
  id: number;
  subInstitutionId: number;
  subInstitutionName: string;
  cityId: number;
  cityName: string;
  countyId: number | null;
  countyName: string | null;
  name: string;
}

export interface AdminTitle {
  id: number;
  subInstitutionId: number | null;
  subInstitutionName: string | null;
  personelTypeCode: number;
  name: string;
}

export interface AdminTitleDetail {
  id: number;
  titleId: number;
  titleName: string;
  name: string;
}

// --- Admin Users ---
export interface AdminUserListItem {
  id: string;
  userName: string;
  name: string;
  surname: string;
  email: string;
  phoneNumber: string | null;
  phoneNumberConfirmed: boolean;
  emailConfirmed: boolean;
  gender: GenderType;
  isLockedOut: boolean;
  lockoutEnd: string | null;
  createdAtUtc: string;
}

export interface AdminUserDetail {
  id: string;
  userName: string;
  name: string;
  surname: string;
  email: string;
  phoneNumber: string | null;
  phoneNumberConfirmed: boolean;
  emailConfirmed: boolean;
  gender: GenderType;
  isLockedOut: boolean;
  lockoutEnd: string | null;
  ipAddress: string | null;
  createdAtUtc: string;
  jobCount: number;
  paymentCount: number;
  isPremium: boolean;
  premiumExpiresAtUtc: string | null;
  roles: string[];
}

// --- Admin Jobs ---
export interface TargetCity {
  cityId: number;
  cityName: string;
  priority: number;
}

export interface AdminJobListItem {
  id: number;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhoneNumber: string | null;
  parentInstitutionName: string;
  subInstitutionName: string;
  institutionName: string;
  cityName: string;
  titleName: string;
  assignmentType: string;
  isActive: boolean;
  createdAtUtc: string;
  sentActionsCount: number;
  receivedActionsCount: number;
}

export interface AdminJobActionSummary {
  id: number;
  jobId: number;
  requestedJobId: number;
  status: JobActionStatus;
  createdAtUtc: string;
  respondedAtUtc: string | null;
}

export interface AdminJobDetail {
  id: number;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhoneNumber: string | null;
  parentInstitutionId: number;
  parentInstitutionName: string;
  subInstitutionId: number;
  subInstitutionName: string;
  institutionId: number;
  institutionName: string;
  cityName: string;
  personelTypeId: number;
  personelTypeName: string;
  titleId: number;
  titleName: string;
  titleDetailId: number | null;
  titleDetailName: string | null;
  assignmentType: AssignmentType;
  disabilitySituation: boolean;
  isActive: boolean;
  createdAtUtc: string;
  targetCities: TargetCity[];
  sentActions: AdminJobActionSummary[];
  receivedActions: AdminJobActionSummary[];
}

// --- Content / Home ---
export interface MediaUploadResult {
  relativePath: string;
  absoluteUrl: string;
}

export interface PdfUploadResult {
  relativePath: string;
  absoluteUrl: string;
  originalFileName: string;
  fileSizeBytes: number;
}

export interface DocumentListItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  summary: string | null;
  fileUrl: string;
  originalFileName: string;
  fileSizeBytes: number;
  downloadCount: number;
  createdAtUtc: string;
}

export interface BannerDto {
  id: number;
  imageUrl: string;
  targetUrl: string;
  createdAtUtc: string;
}

export interface NewsListItem {
  id: number;
  title: string;
  slug: string;
  summary: string;
  imageUrl: string;
  createdAtUtc: string;
}

export interface TopCity {
  cityName: string;
  count: number;
}

export interface RecentMatch {
  index: number;
  fromCity: string;
  toCity: string;
  fromSubInstitution: string;
  toSubInstitution: string;
  personelType: string | null;
  fromTitle: string;
  toTitle: string;
  fromTitleDetail: string | null;
  toTitleDetail: string | null;
  matchedAtUtc: string | null;
}

export interface HomeSummary {
  activeUserCount: number;
  activeJobCount: number;
  approvedMatchCount: number;
  topCities: TopCity[];
  banners: BannerDto[];
  latestNews: NewsListItem[];
  recentMatches: RecentMatch[];
}

export interface LegacyMediaStatus {
  totalReferenced: number;
  presentOnDisk: number;
  missingCount: number;
  sampleMissing: string[];
}

export interface LegacyMediaSyncResult {
  totalReferenced: number;
  alreadyPresent: number;
  downloaded: number;
  failed: number;
  downloadedMegabytes: number;
  failedSamples: string[];
}

// --- Forum ---
export interface ForumTopicListItem {
  id: number;
  title: string;
  contentPreview: string;
  authorDisplayName: string;
  status: ForumStatus;
  approvedCommentsCount: number;
  lastCommentAtUtc: string | null;
  createdAtUtc: string;
}

export interface ForumComment {
  id: number;
  topicId: number;
  topicTitle: string | null;
  content: string;
  authorDisplayName: string;
  status: ForumStatus;
  createdAtUtc: string;
}

export interface AdminForumStats {
  pendingTopicsCount: number;
  pendingCommentsCount: number;
  rejectedTopicsCount: number;
  rejectedCommentsCount: number;
  totalTopicsCount: number;
  totalCommentsCount: number;
}

// --- Mobbing ---
export interface MobbingOptionItem {
  id: number;
  description: string;
  score: number;
}

export interface AdminMobbingReportItem {
  id: number;
  userId: string;
  userFullName: string;
  userPhoneNumber: string | null;
  personelTypeName: string;
  parentInstitutionName: string;
  subInstitutionName: string;
  institutionName: string;
  titleName: string;
  totalScore: number;
  createdAtUtc: string;
  experiences: MobbingOptionItem[];
  perpetrators: MobbingOptionItem[];
  frequencies: MobbingOptionItem[];
  effects: MobbingOptionItem[];
}

export interface MobbingBreakdownItem {
  label: string;
  count: number;
  percentage: number;
  averageScore: number;
}

export interface MobbingTopInstitution {
  rank: number;
  institutionId: number;
  parentInstitutionName: string;
  subInstitutionName: string;
  institutionName: string;
  cityName: string;
  reportCount: number;
  totalScore: number;
  averageScore: number;
  maxScore: number;
}

export interface AdminMobbingStats {
  totalReports: number;
  uniqueInstitutionsCount: number;
  averageScore: number;
  maxScore: number;
  highRiskCount: number;
  last30DaysCount: number;
  topInstitutions: MobbingTopInstitution[];
  byParentInstitution: MobbingBreakdownItem[];
  bySubInstitution: MobbingBreakdownItem[];
  byCity: MobbingBreakdownItem[];
  byPersonelType: MobbingBreakdownItem[];
  byTitle: MobbingBreakdownItem[];
  topExperiences: MobbingBreakdownItem[];
  topPerpetrators: MobbingBreakdownItem[];
  topFrequencies: MobbingBreakdownItem[];
  topEffects: MobbingBreakdownItem[];
}

// --- Questions ---
export interface QuestionListItem {
  id: number;
  title: string;
  authorName: string;
  isActive: boolean;
  isAnswered: boolean;
  lastActivityAtUtc: string;
}

export interface QuestionMessage {
  id: number;
  description: string;
  isAnswer: boolean;
  senderName: string;
  createdAtUtc: string;
}

export interface QuestionDetail {
  id: number;
  title: string;
  isActive: boolean;
  createdAtUtc: string;
  messages: QuestionMessage[];
}

// --- Admin Payments ---
export interface AdminPaymentListItem {
  id: number;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhoneNumber: string | null;
  provider: PaymentProvider;
  status: PaymentStatus;
  amount: number;
  currency: string | null;
  externalTransactionId: string | null;
  paymentType: string | null;
  providerStatus: string | null;
  failedReasonCode: string | null;
  failedReasonMessage: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  expiresAtUtc: string | null;
}

export interface AdminPaymentMonthlyTrend {
  monthKey: string;
  label: string;
  successCount: number;
  revenue: number;
}

export interface AdminPaymentStats {
  totalPayments: number;
  successCount: number;
  failedCount: number;
  createdCount: number;
  totalRevenue: number;
  todayRevenue: number;
  todaySuccessCount: number;
  thisMonthRevenue: number;
  thisMonthSuccessCount: number;
  last30DaysRevenue: number;
  last30DaysSuccessCount: number;
  activeSubscriptionsCount: number;
  monthlyTrend: AdminPaymentMonthlyTrend[];
}
