import { apiRequest } from "./api";
import { getToken, subscribeSession } from "./authSession";
import { randomUUID } from "expo-crypto";
import { createMessageOutbox } from "./messageOutbox";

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
export function sendMessage(conversationId: string, text: string, clientMessageId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clientMessageId)) throw new Error("A valid message UUID is required.");
  const messageText = text.trim();
  if (!messageText || messageText.length > 2000) throw new Error("Enter a message of 1–2000 characters.");
  return request<Message>(`/${encodeURIComponent(conversationId)}/send`, "POST", { messageText, clientMessageId });
}

const outbox = createMessageOutbox(randomUUID, sendMessage);
// Account changes/expiry must never expose or retry another student's draft.
subscribeSession(() => outbox.clear());
export const getPendingMessage = outbox.get;
export const sendIntendedMessage = outbox.send;
