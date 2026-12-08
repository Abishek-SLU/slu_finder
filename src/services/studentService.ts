
import { apiRequest } from "./api";
import { getToken } from "./authSession";

export type StudentProfile = {
    userId: string;
    userName: string;
    fullName: string;
    email: string;
    bio: string | null;
    program: string | null;
    academicYear: string | null;
    major: string | null;
    profileImageUrl: string | null;

    // Privacy settings
    profileVisible: boolean;
};

export type StudentProfileRequest = {
    bio: string;
    program: string;
    academicYear: string;
    major: string;
    profileImageUrl: string | null;
};

export type Interest = {
    id: string;
    name: string;
    category: string;
};

export type DiscoveredStudent = {
    userId: string;
    userName: string;
    fullName: string;
    program: string | null;
    major: string | null;
    academicYear: string | null;
    bio: string | null;
    profileImageUrl: string | null;

    sharedInterestCount: number;
    sharedInterests: string[];

    // Matching algorithm fields
    totalInterestCount: number;
    jaccardScore: number;
    weightedJaccardScore: number;
    matchPercentage: number;
};

async function requireToken(): Promise<string> {
    const token = await getToken();

    if (!token) {
        throw new Error("Please log in again.");
    }

    return token;
}

// Get student profile
export async function getStudentProfile(): Promise<StudentProfile> {
    const token = await requireToken();

    return apiRequest<StudentProfile>(
        "/api/student/profile",
        "GET",
        undefined,
        token
    );
}

// Update student profile
export async function updateStudentProfile(
    profile: StudentProfileRequest
): Promise<StudentProfile> {
    const token = await requireToken();

    return apiRequest<StudentProfile>(
        "/api/student/profile",
        "PUT",
        profile,
        token
    );
}

// Get available interests
export async function getAvailableInterests(): Promise<Interest[]> {
    const token = await requireToken();

    return apiRequest<Interest[]>(
        "/api/student/interests",
        "GET",
        undefined,
        token
    );
}

// Get selected interests
export async function getMyInterests(): Promise<Interest[]> {
    const token = await requireToken();

    return apiRequest<Interest[]>(
        "/api/student/my-interests",
        "GET",
        undefined,
        token
    );
}

// Save student interests
export async function saveMyInterests(
    interestIds: string[]
): Promise<Interest[]> {
    const token = await requireToken();

    return apiRequest<Interest[]>(
        "/api/student/my-interests",
        "PUT",
        { interestIds },
        token
    );
}

// Discover students using matching algorithm
export async function discoverStudents(): Promise<DiscoveredStudent[]> {
    const token = await requireToken();

    return apiRequest<DiscoveredStudent[]>(
        "/api/student/discover",
        "GET",
        undefined,
        token
    );
}

// Update profile visibility
export async function updateProfileVisibility(
    profileVisible: boolean
): Promise<StudentProfile> {
    const token = await requireToken();

    return apiRequest<StudentProfile>(
        "/api/student/profile/visibility",
        "PUT",
        { profileVisible },
        token
    );
}
