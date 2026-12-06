import { isProfileComplete } from "@/services/profileCompletion";
import { getStudentProfile, StudentProfile } from "@/services/studentService";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

type ProfileState = {
  profile: StudentProfile | null;
  loading: boolean;
  error: string;
};
type ProfileContextValue = ProfileState & {
  complete: boolean;
  retry: () => void;
  acceptSavedProfile: (profile: StudentProfile) => void;
};
const ProfileContext = createContext<ProfileContextValue | null>(null);

// The parent keys this provider by token, isolating profiles between accounts.
export function ProfileProvider({
  token,
  children,
}: {
  token: string | null;
  children: ReactNode;
}) {
  const [state, setState] = useState<ProfileState>({
    profile: null,
    loading: !!token,
    error: "",
  });
  const active = useRef(false);
  const generation = useRef(0);
  const load = useCallback(() => {
    if (!token) return;
    const request = ++generation.current;
    void getStudentProfile().then(
      (profile) => {
        if (active.current && request === generation.current)
          setState({ profile, loading: false, error: "" });
      },
      (error) => {
        if (active.current && request === generation.current)
          setState({
            profile: null,
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "Unable to check your profile.",
          });
      },
    );
  }, [token]);
  useEffect(() => {
    active.current = true;
    void load();
    return () => {
      active.current = false;
    };
  }, [load]);
  const acceptSavedProfile = useCallback((profile: StudentProfile) => {
    generation.current++;
    setState({ profile, loading: false, error: "" });
  }, []);
  return (
    <ProfileContext.Provider
      value={{
        ...state,
        complete: isProfileComplete(state.profile),
        retry: () => {
          setState((previous) => ({ ...previous, loading: true, error: "" }));
          void load();
        },
        acceptSavedProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("ProfileProvider is missing");
  return context;
}
