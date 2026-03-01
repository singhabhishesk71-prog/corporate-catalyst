export interface User {
  id?: number;
  email: string;
  name: string;
  career_goal: string;
  current_skills: string;
  language: string;
}

export interface LearningModule {
  id: string;
  title: string;
  description: string;
  estimatedTime: string;
  topics: string[];
  practicalTask: string;
}

export interface LearningPath {
  id?: number;
  user_id?: number;
  title: string;
  description: string;
  modules: LearningModule[];
  skillGapAnalysis?: string;
  created_at?: string;
}

export interface Progress {
  module_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  feedback?: string;
}
