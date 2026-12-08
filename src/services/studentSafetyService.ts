import { apiRequest } from "./api";
import { clearToken, getToken } from "./authSession";

export const reportCategories = ["HARASSMENT", "SPAM", "FAKE_PROFILE", "INAPPROPRIATE_CONTENT", "OTHER"] as const;
export type ReportCategory = typeof reportCategories[number];
export type BlockedStudent = { blockId: string; blockedUserId: string; fullName: string; userName: string; createdOn: string };
async function request<T>(path: string, method = "GET", body?: object) {
  const token = await getToken();
  if (!token) throw new Error("Please log in first.");
  return apiRequest<T>(`/api/student/safety${path}`, method, body, token);
}
export const blockStudent = (id: string) => request<void>(`/block/${encodeURIComponent(id)}`, "POST");
export const unblockStudent = (id: string) => request<void>(`/block/${encodeURIComponent(id)}`, "DELETE");
export const getBlockedStudents = () => request<BlockedStudent[]>("/blocked-students");
export function reportStudent(reportedUserId: string, category: ReportCategory, description: string) {
  if (!reportCategories.includes(category) || !description.trim()) throw new Error("Choose a category and describe what happened.");
  return request<void>("/report", "POST", { reportedUserId, category, description: description.trim() });
}
export async function deleteAccount(password: string, confirmed: boolean) {
  if (!password || confirmed !== true) throw new Error("Enter your password and confirm account deletion.");
  const token = await getToken();
  if (!token) throw new Error("Please log in first.");
  await apiRequest<void>("/api/student/safety/account", "DELETE", { password, confirmed: true }, token);
  await clearToken(token);
}
