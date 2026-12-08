// Retain uncertain sends for the app session, including navigation away and back.
// Never change the text or ID of an intended message after its first attempt.
export type PendingMessage = { messageText: string; clientMessageId: string };
export function createMessageOutbox<T>(uuid: () => string, deliver: (conversationId: string, text: string, clientMessageId: string) => Promise<T>) {
  const pending = new Map<string, PendingMessage>();
  const flights = new Map<string, Promise<T>>();
  return {
    get: (id: string) => pending.get(id),
    clear: () => { pending.clear(); flights.clear(); },
    send(id: string, text: string): Promise<T> {
      const flight = flights.get(id);
      if (flight) return flight;
      let message = pending.get(id);
      if (message && message.messageText !== text.trim()) throw new Error("Retry the unconfirmed message before sending a new one.");
      if (!message) {
        const messageText = text.trim();
        if (!messageText || messageText.length > 2000) throw new Error("Enter a message of 1–2000 characters.");
        message = { messageText, clientMessageId: uuid() };
        pending.set(id, message);
      }
      const intended = message;
      const request = Promise.resolve().then(() => deliver(id, intended.messageText, intended.clientMessageId)).then(result => {
        if (pending.get(id) === intended) pending.delete(id);
        return result;
      }).finally(() => { if (flights.get(id) === request) flights.delete(id); });
      flights.set(id, request);
      return request;
    },
  };
}
