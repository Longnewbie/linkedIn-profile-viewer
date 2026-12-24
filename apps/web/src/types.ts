export interface Experience {
  title: string | null;
  company: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  current: boolean;
  companyLogo: string | null;
}

export interface Education {
  school: string | null;
  degree: string | null;
  fieldOfStudy: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
}

export interface Profile {
  id: string;
  linkedinUrl: string;
  name: string;
  headline: string | null;
  profileImage: string | null;
  location: string | null;
  summary: string | null;
  currentCompany: string | null;
  companyLogo: string | null;
  experiences: Experience[];
  educations: Education[];
  skills: string[];
}

export interface ProfileResponse {
  success: true;
  data: Profile;
  meta: {
    source: 'mock' | 'socialfetch';
    cached: boolean;
    stale: boolean;
    fetchedAt: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}
