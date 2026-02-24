export type SDLCPhase = 'requirements' | 'design' | 'development' | 'testing' | 'deployment' | 'maintenance';

export interface Project {
  id: number;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'on-hold';
  sdlc_phase: SDLCPhase;
  created_at: string;
  tasks?: Task[];
  documents?: Document[];
  milestones?: Milestone[];
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high';
  sdlc_phase: SDLCPhase;
  assignee?: string;
  due_date?: string;
  created_at: string;
}

export interface Document {
  id: number;
  project_id: number;
  title: string;
  content: string;
  type: 'PRD' | 'TechSpec' | 'API' | 'MeetingNotes' | 'Sprint' | 'ChangeLog';
  version: number;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: number;
  project_id: number;
  title: string;
  due_date: string;
  completed: boolean;
}
