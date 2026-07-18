export type UserRole = 'Admin' | 'Data Entry';
export type UserStatus = 'Active' | 'Inactive';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  password?: string;
  isDeleted?: boolean;
  deletedAt?: string;
}

export type StudyShift = 'Full Time' | 'Part Time';

export interface StudentEvaluation {
  id: string;
  studentName: string;
  phoneNumber: string;
  schoolName: string; // Feed school name
  graduationYear: number;
  dateOfVisit: string;
  wantToStudy: boolean;
  reasonsYes?: string[];
  reasonsYesOther?: string;
  reasonsNo?: string[];
  reasonsNoOther?: string;
  interestedFaculty: string;
  interestedDepartment: string;
  studyShift: StudyShift;
  hearAboutZUST: string[];
  hearAboutZUSTOther?: string;
  comments: string;
  createdAt: string;
  createdBy: string; // 'Student' or user ID
  isDeleted: boolean;
  deletedAt?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string; // e.g., 'Created Evaluation', 'Updated User', 'Restored Evaluation'
  details: string;
  timestamp: string;
}

export interface SchoolStats {
  schoolName: string;
  studentCount: number;
  wantToStudyCount: number;
  percentInterested: number;
}

export interface YearlyTarget {
  targetCount: number;
  targetYieldRate: number;
}

export interface SystemSettings {
  logoUrl?: string;
  portalDisplayName?: string;
  yearlyTargets?: Record<string, YearlyTarget>;
}

