
import { apiRequest } from "./api";
import { getToken } from "./authSession";


export type FriendRequest = {
    id: string;
    senderId: string;
    receiverId: string;
    userLowId: string;
    userHighId: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
    createdOn: string;
    modifiedOn: string;
};

export type FriendRequestDetails = {
    requestId: string;

    senderId: string;
    senderName: string;
    senderUserName: string;

    receiverId: string;
    receiverName: string;
    receiverUserName: string;

    status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
    createdOn: string;
    modifiedOn: string;
};

async function requireToken(): Promise<string> {
    const token = await getToken();

    if (!token) {
        throw new Error("Please login first");
    }

    return token;
}

export async function sendFriendRequest(
    receiverId: string
): Promise<FriendRequest> {
    const token = await requireToken();

    return apiRequest<FriendRequest>(
        `/api/student/friends/request/${encodeURIComponent(receiverId)}`,
        "POST",
        undefined,
        token
    );
}

// Incoming pending requests
export async function getIncomingRequests():
    Promise<FriendRequestDetails[]> {
    const token = await requireToken();

    return apiRequest<FriendRequestDetails[]>(
        "/api/student/friends/incoming",
        "GET",
        undefined,
        token
    );
}

export async function getOutgoingRequests():
    Promise<FriendRequestDetails[]> {
    const token = await requireToken();

    return apiRequest<FriendRequestDetails[]>(
        "/api/student/friends/outgoing",
        "GET",
        undefined,
        token
    );
}

export async function getConnections():
    Promise<FriendRequestDetails[]> {
    const token = await requireToken();

    return apiRequest<FriendRequestDetails[]>(
        "/api/student/friends/connections",
        "GET",
        undefined,
        token
    );
}

export async function acceptFriendRequest(
    requestId: string
): Promise<FriendRequest> {
    const token = await requireToken();

    return apiRequest<FriendRequest>(
        `/api/student/friends/${encodeURIComponent(requestId)}/accept`,
        "PUT",
        undefined,
        token
    );
}

export async function rejectFriendRequest(
    requestId: string
): Promise<FriendRequest> {
    const token = await requireToken();

    return apiRequest<FriendRequest>(
        `/api/student/friends/${encodeURIComponent(requestId)}/reject`,
        "PUT",
        undefined,
        token
    );
}

export async function cancelFriendRequest(
    requestId: string
): Promise<FriendRequest> {
    const token = await requireToken();

    return apiRequest<FriendRequest>(
        `/api/student/friends/${encodeURIComponent(requestId)}/cancel`,
        "PUT",
        undefined,
        token
    );
}

export async function removeConnection(
    requestId: string
): Promise<FriendRequest> {
    const token = await requireToken();

    return apiRequest<FriendRequest>(
        `/api/student/friends/${encodeURIComponent(requestId)}/remove`,
        "PUT",
        undefined,
        token
    );
}
