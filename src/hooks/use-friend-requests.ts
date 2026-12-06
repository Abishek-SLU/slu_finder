import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  acceptFriendRequest, cancelFriendRequest, getConnections,
  getIncomingRequests, getOutgoingRequests, rejectFriendRequest,
  removeConnection, type FriendRequestDetails,
} from "../services/friendService";

export type FriendAction = "accept" | "reject" | "cancel" | "remove";
type Lists = { incoming: FriendRequestDetails[]; outgoing: FriendRequestDetails[]; connections: FriendRequestDetails[] };
const emptyLists = (): Lists => ({ incoming: [], outgoing: [], connections: [] });
const actions = { accept: acceptFriendRequest, reject: rejectFriendRequest, cancel: cancelFriendRequest, remove: removeConnection };

export function otherStudent(request: FriendRequestDetails, userId: string) {
  return request.senderId === userId
    ? { name: request.receiverName, username: request.receiverUserName }
    : { name: request.senderName, username: request.senderUserName };
}

export function selectRequests(lists: Lists, userId: string): Lists {
  const unique = (rows: FriendRequestDetails[], predicate: (row: FriendRequestDetails) => boolean) =>
    [...new Map(rows.filter(row => row.requestId && row.senderId !== row.receiverId && predicate(row))
      .map(row => [row.requestId, row])).values()];
  const connections = unique(lists.connections, row => row.status === "ACCEPTED" &&
    (row.senderId === userId || row.receiverId === userId));
  const connected = new Set(connections.map(row => row.requestId));
  return {
    incoming: unique(lists.incoming, row => row.status === "PENDING" && row.receiverId === userId && !connected.has(row.requestId)),
    outgoing: unique(lists.outgoing, row => row.status === "PENDING" && row.senderId === userId && !connected.has(row.requestId)),
    connections,
  };
}

export function useFriendRequests(userId: string) {
  const [lists, setLists] = useState<Lists>(emptyLists);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const focused = useRef(false);
  const generation = useRef(0);
  const mutation = useRef(false);
  const current = useRef<Lists | null>(null);

  const loadRequests = useCallback(async (actionError = "") => {
    if (!focused.current || mutation.current) return;
    const version = ++generation.current;
    current.current = null;
    setReady(false);
    setLoading(true);
    setError(actionError);
    try {
      if (!userId) throw new Error("Unable to identify your student profile.");
      const [incoming, outgoing, connections] = await Promise.all([
        getIncomingRequests(), getOutgoingRequests(), getConnections(),
      ]);
      if (!focused.current || version !== generation.current) return;
      const next = selectRequests({ incoming, outgoing, connections }, userId);
      current.current = next;
      setLists(next);
      setReady(true);
    } catch (err) {
      if (!focused.current || version !== generation.current) return;
      const message = err instanceof Error ? err.message : "Unable to load requests.";
      setError(actionError ? `${actionError} Refresh failed: ${message}` : message);
    } finally {
      if (focused.current && version === generation.current) setLoading(false);
    }
  }, [userId]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    if (!mutation.current) setSavingId(null);
    // A mutation may still be finishing after returning to this screen.
    setLoading(true);
    void loadRequests();
    return () => {
      focused.current = false;
      generation.current++;
      current.current = null;
    };
  }, [loadRequests]));

  async function handleAction(requestId: string, action: FriendAction) {
    const snapshot = current.current;
    if (!focused.current || mutation.current || !snapshot) return;
    const rows = action === "remove" ? snapshot.connections : action === "cancel" ? snapshot.outgoing : snapshot.incoming;
    if (!rows.some(row => row.requestId === requestId)) return;
    // Lock synchronously: a second tap can arrive before React renders disabled buttons.
    mutation.current = true;
    current.current = null;
    generation.current++;
    setReady(false);
    setSavingId(requestId);
    setError("");
    let actionError = "";
    try {
      await actions[action](requestId);
    } catch (err) {
      actionError = err instanceof Error ? err.message : "Unable to update request.";
    } finally {
      mutation.current = false;
      if (focused.current) {
        setSavingId(null);
        // Reconcile even on failure: the server may have completed a timed-out request.
        await loadRequests(actionError);
      }
    }
  }

  return { ...lists, loading, savingId, error, ready, loadRequests, handleAction };
}
