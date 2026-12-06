import { apiRequest } from "./api";
import { getToken } from "./authSession";

// Matches MessageDTO, ConversationDTO and the start endpoint's Conversation entity.
export type Message = {
  messageId: string; conversationId: string; senderId: string;
  senderName: string; senderUserName: string; messageText: string; createdOn: string;
};
export type Conversation = {
  conversationId: string; friendRequestId: string; otherStudentId: string;
  otherStudentName: string; otherStudentUserName: string;
  lastMessage: string | null; lastMessageOn: string | null;
};
export type StartedConversation = { id: string; friendRequestId: string; createdOn: string };
async function request<T>(endpoint: string, method = "GET", body?: object): Promise<T> {
  const token = await getToken();
  if (!token) throw new Error("Please log in first.");
  return apiRequest<T>(`/api/student/messages${endpoint}`, method, body, token);
}
export function startConversation(friendRequestId: string) {
  return request<StartedConversation>(`/start/${encodeURIComponent(friendRequestId)}`, "POST");
}
export function getConversations() { return request<Conversation[]>("/conversations"); }
export function getMessages(conversationId: string) {
  return request<Message[]>(`/${encodeURIComponent(conversationId)}`);
}
export function sendMessage(conversationId: string, text: string) {
  const messageText = text.trim();
  if (!messageText || messageText.length > 2000) throw new Error("Enter a message of 1–2000 characters.");
  return request<Message>(`/${encodeURIComponent(conversationId)}/send`, "POST", { messageText });
}
