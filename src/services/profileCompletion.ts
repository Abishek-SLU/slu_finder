import type { StudentProfile } from "./studentService";

export function isProfileComplete(profile: StudentProfile | null): boolean {
  return !!profile && [profile.program, profile.major, profile.academicYear]
    .every(value => typeof value === "string" && value.trim().length > 0);
}
