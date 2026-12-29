// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface BlockParticipantInput {
  participantId: string;
}
export interface BlockParticipantOutput {
  ok: boolean;
}
export function blockParticipant(input: BlockParticipantInput): Promise<BlockParticipantOutput> {
  return api.post<BlockParticipantOutput>(`/api/public/blocks`, input);
}

export interface CreateAvatarUploadInput {
  extension: "jpg" | "jpeg" | "png" | "webp" | "heic";
}
export interface CreateAvatarUploadOutput {
  path: string;
  uploadUrl: string;
}
export function createAvatarUpload(input: CreateAvatarUploadInput): Promise<CreateAvatarUploadOutput> {
  return api.post<CreateAvatarUploadOutput>(`/api/public/profile/avatar-upload`, input);
}

export interface CreateExpenseInput {
  planId: string;
  payerId: string;
  amount: number;
  currency: "SEK" | "EUR" | "USD" | "CZK" | "NOK" | "DKK" | "GBP";
  description: string;
  splitMode: "equal" | "percent";
  /**
   * @minItems 1
   * @maxItems 100
   */
  shares: {
    participantId: string;
    percent: number;
  }[];
}
export interface CreateExpenseOutput {
  id: string;
}
export function createExpense(input: CreateExpenseInput): Promise<CreateExpenseOutput> {
  return api.post<CreateExpenseOutput>(`/api/public/expenses`, input);
}

export interface CreateMemoryInput {
  planId: string;
  path: string;
  mediaType: "image" | "video";
}
export interface CreateMemoryOutput {
  id: string;
}
export function createMemory(input: CreateMemoryInput): Promise<CreateMemoryOutput> {
  return api.post<CreateMemoryOutput>(`/api/public/memories`, input);
}

export interface CreateMemoryUploadInput {
  planId: string;
  extension: "jpg" | "jpeg" | "png" | "webp" | "heic" | "mp4" | "mov";
}
export interface CreateMemoryUploadOutput {
  path: string;
  uploadUrl: string;
}
export function createMemoryUpload(input: CreateMemoryUploadInput): Promise<CreateMemoryUploadOutput> {
  return api.post<CreateMemoryUploadOutput>(`/api/public/memories/upload`, input);
}

export interface CreatePlanInput {
  planType: "resa" | "event" | "helg" | "annat";
  subcategory: "kompisresa" | "svensexa" | "mohippa" | "skidresa" | "sportresa" | null;
  title?: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
}
export interface CreatePlanOutput {
  id: string;
  shareCode: string;
  planType: string;
  subcategory: string | null;
  title: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
}
export function createPlan(input: CreatePlanInput): Promise<CreatePlanOutput> {
  return api.post<CreatePlanOutput>(`/api/public/plans`, input);
}

export interface CreateSettlementInput {
  planId: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency: "SEK" | "EUR" | "USD" | "CZK" | "NOK" | "DKK" | "GBP";
}
export interface CreateSettlementOutput {
  id: string;
}
export function createSettlement(input: CreateSettlementInput): Promise<CreateSettlementOutput> {
  return api.post<CreateSettlementOutput>(`/api/public/settlements`, input);
}

export interface CreateTodoInput {
  planId: string;
  title: string;
  /**
   * @maxItems 50
   */
  assigneeIds: string[];
}
export interface CreateTodoOutput {
  id: string;
}
export function createTodo(input: CreateTodoInput): Promise<CreateTodoOutput> {
  return api.post<CreateTodoOutput>(`/api/public/todos`, input);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/profile`);
}

export interface GetPlanInput {
  code: string;
}
export interface GetPlanOutput {
  plan: {
    id: string;
    shareCode: string;
    planType: string;
    subcategory: string | null;
    title: string;
    destination: string;
    startDate: string | null;
    endDate: string | null;
    createdAt: string;
  };
  shareUrl: string;
  participants: {
    id: string;
    name: string;
    color: string;
    avatarUrl: string | null;
  }[];
  meParticipantId: string | null;
  blockedParticipantIds: string[];
}
export function getPlan(input: GetPlanInput): Promise<GetPlanOutput> {
  const { code, ...rest } = input;
  return api.get<GetPlanOutput>(`/api/public/plans/${encodeURIComponent(String(code))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetProfileOutput {
  displayName: string;
  avatarUrl: string | null;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`);
}

export interface JoinPlanInput {
  code: string;
}
export interface JoinPlanOutput {
  participantId: string;
}
export function joinPlan(input: JoinPlanInput): Promise<JoinPlanOutput> {
  const { code, ...rest } = input;
  return api.post<JoinPlanOutput>(`/api/public/plans/${encodeURIComponent(String(code))}/join`, rest);
}

export interface ListExpensesInput {
  planId: string;
}
export interface ListExpensesOutput {
  expenses: {
    id: string;
    payerId: string;
    amount: number;
    currency: string;
    description: string;
    splitMode: string;
    createdAt: string;
    shares: {
      participantId: string;
      percent: number;
    }[];
  }[];
  settlements: {
    id: string;
    fromParticipantId: string;
    toParticipantId: string;
    amount: number;
    currency: string;
    createdAt: string;
  }[];
}
export function listExpenses(input: ListExpensesInput): Promise<ListExpensesOutput> {
  return api.get<ListExpensesOutput>(`/api/public/expenses` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMemoriesInput {
  planId: string;
}
export interface ListMemoriesOutput {
  memories: {
    id: string;
    uploaderName: string;
    mediaType: string;
    caption: string | null;
    url: string | null;
    createdAt: string;
  }[];
}
export function listMemories(input: ListMemoriesInput): Promise<ListMemoriesOutput> {
  return api.get<ListMemoriesOutput>(`/api/public/memories` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMessagesInput {
  planId: string;
}
export interface ListMessagesOutput {
  messages: {
    id: string;
    participantId: string | null;
    authorName: string;
    body: string;
    createdAt: string;
  }[];
}
export function listMessages(input: ListMessagesInput): Promise<ListMessagesOutput> {
  return api.get<ListMessagesOutput>(`/api/public/messages` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMyPlansOutput {
  plans: {
    id: string;
    shareCode: string;
    planType: string;
    subcategory: string | null;
    title: string;
    destination: string;
    startDate: string | null;
    endDate: string | null;
    createdAt: string;
  }[];
}
export function listMyPlans(): Promise<ListMyPlansOutput> {
  return api.get<ListMyPlansOutput>(`/api/public/plans`);
}

export interface ListTodosInput {
  planId: string;
}
export interface ListTodosOutput {
  todos: {
    id: string;
    title: string;
    done: boolean;
    createdAt: string;
    assigneeIds: string[];
  }[];
}
export function listTodos(input: ListTodosInput): Promise<ListTodosOutput> {
  return api.get<ListTodosOutput>(`/api/public/todos` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ReportContentInput {
  planId: string;
  contentType: "message" | "memory";
  contentId: string;
  reason?: string;
}
export interface ReportContentOutput {
  ok: boolean;
}
export function reportContent(input: ReportContentInput): Promise<ReportContentOutput> {
  return api.post<ReportContentOutput>(`/api/public/reports`, input);
}

export interface SendMessageInput {
  planId: string;
  body: string;
}
export interface SendMessageOutput {
  id: string;
  participantId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  return api.post<SendMessageOutput>(`/api/public/messages`, input);
}

export interface SetTodoDoneInput {
  planId: string;
  todoId: string;
  done: boolean;
}
export interface SetTodoDoneOutput {
  ok: boolean;
}
export function setTodoDone(input: SetTodoDoneInput): Promise<SetTodoDoneOutput> {
  return api.patch<SetTodoDoneOutput>(`/api/public/todos`, input);
}

export interface UnblockParticipantInput {
  participantId: string;
}
export interface UnblockParticipantOutput {
  ok: boolean;
}
export function unblockParticipant(input: UnblockParticipantInput): Promise<UnblockParticipantOutput> {
  return api.delete<UnblockParticipantOutput>(`/api/public/blocks` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface UpdateProfileInput {
  displayName?: string;
  avatarPath?: string;
}
export interface UpdateProfileOutput {
  displayName: string;
  avatarUrl: string | null;
}
export function updateProfile(input: UpdateProfileInput = {}): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input);
}
