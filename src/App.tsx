/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  CheckSquare, 
  Settings, 
  Plus, 
  Search, 
  Bell, 
  ChevronRight,
  Clock,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  FilePlus,
  BarChart3,
  Calendar,
  User,
  MoreVertical,
  Loader2,
  Send,
  Sparkles,
  Download,
  Github,
  Trello,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { Project, Task, Document, SDLCPhase } from './types';
import { geminiService } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'projects' | 'docs' | 'tasks' | 'reports'>('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      setProjects(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const fetchProjectDetails = async (id: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${id}`);
      const data = await res.json();
      setSelectedProject(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        fetchProjects();
        (e.target as HTMLFormElement).reset();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAiAction = async (action: 'prd' | 'report' | 'tasks' | 'export' | 'sprint', input?: string, platform?: 'jira' | 'trello' | 'github') => {
    setIsAiLoading(true);
    try {
      if (action === 'prd' && input) {
        const prd = await geminiService.generatePRD(input);
        setAiResponse(prd);
      } else if (action === 'report' && selectedProject) {
        const report = await geminiService.generateStatusReport(selectedProject, 'stakeholder');
        setAiResponse(report);
      } else if (action === 'sprint' && selectedProject) {
        const report = await geminiService.generateSprintReport({
          project: selectedProject.name,
          tasks: selectedProject.tasks,
          milestones: selectedProject.milestones,
          phase: selectedProject.sdlc_phase
        });
        setAiResponse(report);
      } else if (action === 'export' && selectedProject && platform) {
        const exportData = await geminiService.generateExport(selectedProject, platform);
        setAiResponse(`### ${platform.toUpperCase()} Export Data\n\n${exportData}`);
      } else if (action === 'tasks' && input && selectedProject) {
        const result = await geminiService.extractTasksFromNotes(input);
        // Automatically add tasks to the project
        for (const task of result.tasks) {
          await fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              project_id: selectedProject.id,
              title: task.title,
              description: task.description,
              priority: task.priority,
              status: 'todo'
            }),
          });
        }
        fetchProjectDetails(selectedProject.id);
        setAiResponse("Tasks extracted and added to the project!");
      }
    } catch (err) {
      console.error(err);
      setAiResponse("AI error occurred.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const updateProjectPhase = async (id: number, phase: SDLCPhase) => {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sdlc_phase: phase }),
      });
      if (res.ok) {
        fetchProjectDetails(id);
        fetchProjects();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedProject) return;

    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const priority = formData.get('priority') as string;
    const assignee = formData.get('assignee') as string;
    
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProject.id,
          title,
          description,
          priority,
          assignee,
          sdlc_phase: selectedProject.sdlc_phase || 'requirements',
          status: 'todo'
        }),
      });
      if (res.ok) {
        fetchProjectDetails(selectedProject.id);
        setIsTaskModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok && selectedProject) {
        fetchProjectDetails(selectedProject.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-[#E5E7EB] flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <Sparkles size={20} />
          </div>
          <h1 className="font-bold text-xl tracking-tight">DevSync AI</h1>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          <SidebarItem 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={<BarChart3 size={20} />} 
            label="Projects" 
            active={activeTab === 'projects'} 
            onClick={() => setActiveTab('projects')} 
          />
          <SidebarItem 
            icon={<FileText size={20} />} 
            label="Documentation" 
            active={activeTab === 'docs'} 
            onClick={() => setActiveTab('docs')} 
          />
          <SidebarItem 
            icon={<CheckSquare size={20} />} 
            label="Tasks" 
            active={activeTab === 'tasks'} 
            onClick={() => setActiveTab('tasks')} 
          />
          <SidebarItem 
            icon={<TrendingUp size={20} />} 
            label="Reports" 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
          />
        </nav>

        <div className="p-4 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <User size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">PM Assistant</p>
              <p className="text-xs text-gray-500 truncate">Admin Role</p>
            </div>
            <Settings size={16} className="text-gray-400" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-bottom border-[#E5E7EB] flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search projects, docs, tasks..." 
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <button 
              onClick={() => setSelectedProject(null)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <Plus size={18} />
              New Project
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="flex items-end justify-between">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight">Welcome back, PM</h2>
                    <p className="text-gray-500 mt-1">Here's what's happening across your projects today.</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-500">Monday, Feb 23, 2026</p>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard title="Active Projects" value={projects.length.toString()} icon={<BarChart3 className="text-indigo-600" />} trend="+2 this month" />
                  <StatCard title="Open Tasks" value="24" icon={<CheckSquare className="text-emerald-600" />} trend="-5 from yesterday" />
                  <StatCard title="Docs Updated" value="12" icon={<FileText className="text-amber-600" />} trend="3 new today" />
                  <StatCard title="Team Velocity" value="84%" icon={<TrendingUp className="text-rose-600" />} trend="+12% increase" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Recent Projects */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Recent Projects</h3>
                      <button className="text-indigo-600 text-sm font-medium hover:underline">View all</button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {projects.map(project => (
                        <ProjectCard 
                          key={project.id} 
                          project={project} 
                          onClick={() => {
                            fetchProjectDetails(project.id);
                            setActiveTab('projects');
                          }} 
                        />
                      ))}
                      {projects.length === 0 && (
                        <div className="col-span-2 p-12 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-400">
                          <BarChart3 size={48} className="mb-4 opacity-20" />
                          <p>No projects found. Create your first one!</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI Assistant Quick Actions */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">AI Assistant</h3>
                    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-sm space-y-4">
                      <p className="text-sm text-gray-600">I can help you with documentation, task extraction, and reporting.</p>
                      <div className="space-y-2">
                        <AiActionBtn 
                          icon={<FilePlus size={18} />} 
                          label="Generate PRD" 
                          onClick={() => {
                            const prompt = window.prompt("What is the product about?");
                            if (prompt) handleAiAction('prd', prompt);
                          }}
                        />
                        <AiActionBtn 
                          icon={<MessageSquare size={18} />} 
                          label="Extract Tasks from Notes" 
                          onClick={() => {
                            const notes = window.prompt("Paste your meeting notes here:");
                            if (notes) handleAiAction('tasks', notes);
                          }}
                        />
                        <AiActionBtn 
                          icon={<TrendingUp size={18} />} 
                          label="Generate Status Report" 
                          onClick={() => handleAiAction('report')}
                        />
                      </div>
                      
                      {isAiLoading && (
                        <div className="flex items-center justify-center p-4">
                          <Loader2 className="animate-spin text-indigo-600" />
                        </div>
                      )}

                      {aiResponse && (
                        <div className="mt-4 p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-xs overflow-auto max-h-60">
                          <Markdown>{aiResponse}</Markdown>
                          <button 
                            onClick={() => setAiResponse(null)}
                            className="mt-2 text-indigo-600 font-medium hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'projects' && (
              <motion.div 
                key="projects"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col"
              >
                {selectedProject ? (
                  <div className="space-y-6 pb-20">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <button onClick={() => setSelectedProject(null)} className="hover:text-indigo-600">Projects</button>
                      <ChevronRight size={14} />
                      <span className="text-gray-900 font-medium">{selectedProject.name}</span>
                    </div>

                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-3xl font-bold">{selectedProject.name}</h2>
                        <p className="text-gray-500 mt-1 max-w-2xl">{selectedProject.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex bg-white border border-gray-200 rounded-lg p-1">
                          <ExportBtn icon={<Download size={16} />} label="Jira" onClick={() => handleAiAction('export', undefined, 'jira')} />
                          <ExportBtn icon={<Trello size={16} />} label="Trello" onClick={() => handleAiAction('export', undefined, 'trello')} />
                          <ExportBtn icon={<Github size={16} />} label="GitHub" onClick={() => handleAiAction('export', undefined, 'github')} />
                        </div>
                        <button className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50">Edit</button>
                        <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">Share</button>
                      </div>
                    </div>

                    {/* SDLC Progress Bar */}
                    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="font-semibold flex items-center gap-2">
                          <Layers size={18} className="text-indigo-600" />
                          SDLC Phase
                        </h3>
                        <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                          Current: {selectedProject.sdlc_phase}
                        </span>
                      </div>
                      <div className="relative">
                        <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-100 -translate-y-1/2 z-0"></div>
                        <div className="relative z-10 flex justify-between">
                          <SDLCStep 
                            phase="requirements" 
                            current={selectedProject.sdlc_phase} 
                            onClick={() => updateProjectPhase(selectedProject.id, 'requirements')} 
                          />
                          <SDLCStep 
                            phase="design" 
                            current={selectedProject.sdlc_phase} 
                            onClick={() => updateProjectPhase(selectedProject.id, 'design')} 
                          />
                          <SDLCStep 
                            phase="development" 
                            current={selectedProject.sdlc_phase} 
                            onClick={() => updateProjectPhase(selectedProject.id, 'development')} 
                          />
                          <SDLCStep 
                            phase="testing" 
                            current={selectedProject.sdlc_phase} 
                            onClick={() => updateProjectPhase(selectedProject.id, 'testing')} 
                          />
                          <SDLCStep 
                            phase="deployment" 
                            current={selectedProject.sdlc_phase} 
                            onClick={() => updateProjectPhase(selectedProject.id, 'deployment')} 
                          />
                          <SDLCStep 
                            phase="maintenance" 
                            current={selectedProject.sdlc_phase} 
                            onClick={() => updateProjectPhase(selectedProject.id, 'maintenance')} 
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Tasks Column */}
                      <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                          <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h3 className="font-semibold flex items-center gap-2">
                              <CheckSquare size={18} className="text-indigo-600" />
                              Tasks
                            </h3>
                            <button 
                              onClick={() => setIsTaskModalOpen(true)}
                              className="text-xs font-medium text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded"
                            >
                              Add Task
                            </button>
                            <button 
                              onClick={async () => {
                                setIsAiLoading(true);
                                const insights = await geminiService.getPMInsights(selectedProject);
                                setAiResponse(insights);
                                setIsAiLoading(false);
                              }}
                              className="text-xs font-medium text-amber-600 hover:bg-amber-50 px-2 py-1 rounded flex items-center gap-1"
                            >
                              <Sparkles size={12} />
                              Get AI Insights
                            </button>
                          </div>
                          <div className="divide-y divide-gray-100">
                            {selectedProject.tasks?.map(task => (
                              <div key={task.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors group">
                                <input 
                                  type="checkbox" 
                                  className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer" 
                                  checked={task.status === 'done'} 
                                  onChange={() => toggleTaskStatus(task)}
                                />
                                <div className="flex-1">
                                  <h4 className={cn("text-sm font-medium", task.status === 'done' && "line-through text-gray-400")}>{task.title}</h4>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className={cn(
                                      "text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded",
                                      task.priority === 'high' ? "bg-red-100 text-red-700" : 
                                      task.priority === 'medium' ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                                    )}>
                                      {task.priority}
                                    </span>
                                    {task.due_date && (
                                      <span className="text-xs text-gray-400 flex items-center gap-1">
                                        <Clock size={12} />
                                        {task.due_date}
                                      </span>
                                    )}
                                    {task.assignee && (
                                      <span className="text-xs text-indigo-500 flex items-center gap-1 font-medium">
                                        <User size={12} />
                                        {task.assignee}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-600">
                                  <MoreVertical size={16} />
                                </button>
                              </div>
                            ))}
                            {(!selectedProject.tasks || selectedProject.tasks.length === 0) && (
                              <div className="p-8 text-center text-gray-400 text-sm italic">
                                No tasks yet.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Sidebar Info */}
                      <div className="space-y-6">
                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                          <h3 className="font-semibold mb-4">Project Health</h3>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-500">Completion</span>
                              <span className="font-medium">65%</span>
                            </div>
                            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-600 rounded-full" style={{ width: '65%' }}></div>
                            </div>
                            <div className="pt-4 border-t border-gray-100">
                              <div className="flex items-center gap-2 text-amber-600 text-sm font-medium">
                                <AlertCircle size={16} />
                                2 tasks overdue
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                          <h3 className="font-semibold mb-4">Documents</h3>
                          <div className="space-y-3">
                            {selectedProject.documents?.map(doc => (
                              <div 
                                key={doc.id} 
                                onClick={() => setSelectedDocument(doc)}
                                className={cn(
                                  "flex items-center gap-3 p-2 rounded-lg cursor-pointer group transition-all",
                                  selectedDocument?.id === doc.id ? "bg-indigo-50 text-indigo-600" : "hover:bg-gray-50"
                                )}
                              >
                                <div className={cn(
                                  "w-8 h-8 rounded flex items-center justify-center transition-colors",
                                  selectedDocument?.id === doc.id ? "bg-indigo-100 text-indigo-600" : "bg-gray-100 text-gray-500 group-hover:bg-indigo-50 group-hover:text-indigo-600"
                                )}>
                                  <FileText size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">{doc.title}</p>
                                  <p className="text-[10px] text-gray-400 uppercase tracking-tight">{doc.type}</p>
                                </div>
                              </div>
                            ))}
                            <button className="w-full py-2 border border-dashed border-gray-200 rounded-lg text-xs font-medium text-gray-500 hover:border-indigo-300 hover:text-indigo-600 transition-all">
                              + Add Document
                            </button>
                          </div>
                        </div>

                        {/* Document Viewer Modal/Overlay */}
                        <AnimatePresence>
                          {selectedDocument && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="fixed inset-0 z-[60] flex items-center justify-center p-8 bg-black/20 backdrop-blur-sm"
                              onClick={() => setSelectedDocument(null)}
                            >
                              <div 
                                className="bg-white w-full max-w-4xl h-full max-h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                                onClick={e => e.stopPropagation()}
                              >
                                <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                                  <div>
                                    <h3 className="text-xl font-bold">{selectedDocument.title}</h3>
                                    <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">{selectedDocument.type} • Version {selectedDocument.version}</p>
                                  </div>
                                  <button 
                                    onClick={() => setSelectedDocument(null)}
                                    className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                                  >
                                    <Plus className="rotate-45" size={24} />
                                  </button>
                                </div>
                                <div className="flex-1 overflow-y-auto p-8 markdown-body">
                                  <Markdown>{selectedDocument.content}</Markdown>
                                </div>
                                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                                  <button className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">Edit Document</button>
                                  <button className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">Download PDF</button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-3xl font-bold">Projects</h2>
                      <div className="flex gap-2">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                          <input type="text" placeholder="Filter projects..." className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* Create New Project Card */}
                      <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-4 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all cursor-pointer group">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                          <Plus size={24} />
                        </div>
                        <div>
                          <h3 className="font-semibold">Start New Project</h3>
                          <p className="text-sm text-gray-500">Define goals, scope, and team.</p>
                        </div>
                        <form onSubmit={handleCreateProject} className="w-full space-y-2 mt-4">
                          <input name="name" placeholder="Project Name" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" required />
                          <textarea name="description" placeholder="Brief description..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" rows={2}></textarea>
                          <button type="submit" className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium">Create</button>
                        </form>
                      </div>

                      {projects.map(project => (
                        <ProjectCard 
                          key={project.id} 
                          project={project} 
                          onClick={() => fetchProjectDetails(project.id)} 
                        />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'docs' && (
              <motion.div 
                key="docs"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-bold">Documentation</h2>
                  <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                    <FilePlus size={18} />
                    New Doc
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  <div className="space-y-6">
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Categories</h3>
                      <nav className="space-y-1">
                        <DocCategoryItem label="All Documents" count={12} active />
                        <DocCategoryItem label="PRDs" count={3} />
                        <DocCategoryItem label="Technical Specs" count={4} />
                        <DocCategoryItem label="API Docs" count={2} />
                        <DocCategoryItem label="Meeting Notes" count={3} />
                      </nav>
                    </div>
                  </div>

                  <div className="lg:col-span-3 space-y-4">
                    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-100">
                          <tr>
                            <th className="px-6 py-3 font-semibold text-gray-600">Name</th>
                            <th className="px-6 py-3 font-semibold text-gray-600">Project</th>
                            <th className="px-6 py-3 font-semibold text-gray-600">Type</th>
                            <th className="px-6 py-3 font-semibold text-gray-600">Last Updated</th>
                            <th className="px-6 py-3"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          <DocRow name="Mobile App PRD" project="Project Alpha" type="PRD" date="2 hours ago" />
                          <DocRow name="Authentication API" project="Project Beta" type="API" date="Yesterday" />
                          <DocRow name="Infrastructure Design" project="Project Alpha" type="TechSpec" date="Feb 20, 2026" />
                          <DocRow name="Sprint 12 Retrospective" project="Project Gamma" type="MeetingNotes" date="Feb 18, 2026" />
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'tasks' && (
              <motion.div 
                key="tasks"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-bold">Tasks</h2>
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium">Board View</button>
                    <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium">List View</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  <TaskColumn title="To Do" count={8} color="bg-gray-400" />
                  <TaskColumn title="In Progress" count={4} color="bg-indigo-500" />
                  <TaskColumn title="Review" count={2} color="bg-amber-500" />
                  <TaskColumn title="Done" count={12} color="bg-emerald-500" />
                </div>
              </motion.div>
            )}

            {activeTab === 'reports' && (
              <motion.div 
                key="reports"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-bold">Reports & Insights</h2>
                  <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                    <Sparkles size={18} />
                    Generate New Report
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm space-y-6">
                    <h3 className="text-xl font-bold">AI Project Analysis</h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
                        <h4 className="font-semibold text-emerald-800 flex items-center gap-2 mb-2">
                          <TrendingUp size={18} />
                          Positive Trends
                        </h4>
                        <ul className="text-sm text-emerald-700 space-y-1 list-disc list-inside">
                          <li>Development velocity increased by 15% in Sprint 4</li>
                          <li>Documentation coverage reached 90% for core APIs</li>
                          <li>Stakeholder approval cycle time reduced by 2 days</li>
                        </ul>
                      </div>

                      <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl">
                        <h4 className="font-semibold text-amber-800 flex items-center gap-2 mb-2">
                          <AlertCircle size={18} />
                          Potential Risks
                        </h4>
                        <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
                          <li>Project Beta is trending 10% behind schedule</li>
                          <li>Resource bottleneck detected in QA for Project Alpha</li>
                          <li>3 high-priority bugs unresolved for over 7 days</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm space-y-6">
                    <h3 className="text-xl font-bold">Recent Reports</h3>
                    <div className="space-y-3">
                      <ReportItem title="Monthly Stakeholder Summary" date="Feb 1, 2026" type="Executive" />
                      <ReportItem title="Sprint 4 Technical Update" date="Jan 28, 2026" type="Technical" />
                      <ReportItem title="Q1 Roadmap Review" date="Jan 15, 2026" type="Strategic" />
                      <ReportItem title="Infrastructure Audit Report" date="Jan 10, 2026" type="Technical" />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* AI Chat Overlay (Floating) */}
      <div className="fixed bottom-8 right-8 z-50">
        <AiChatWindow />
      </div>

      {/* Task Creation Modal */}
      <AnimatePresence>
        {isTaskModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsTaskModalOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                <h3 className="text-lg font-bold">Create New Task</h3>
                <button onClick={() => setIsTaskModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full">
                  <Plus className="rotate-45" size={20} />
                </button>
              </div>
              <form onSubmit={handleCreateTask} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Title</label>
                  <input name="title" required className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 outline-none" placeholder="Task title..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Description</label>
                  <textarea name="description" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 outline-none h-24" placeholder="Optional details..."></textarea>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Priority</label>
                    <select name="priority" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 outline-none">
                      <option value="low">Low</option>
                      <option value="medium" selected>Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Assignee</label>
                    <input name="assignee" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 outline-none" placeholder="Name..." />
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setIsTaskModalOpen(false)} className="flex-1 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
                  <button type="submit" className="flex-1 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">Create Task</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ExportBtn({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-indigo-600 transition-all"
    >
      {icon}
      {label}
    </button>
  );
}

function SDLCStep({ phase, current, onClick }: { phase: SDLCPhase, current: SDLCPhase, onClick: () => void }) {
  const phases: SDLCPhase[] = ['requirements', 'design', 'development', 'testing', 'deployment', 'maintenance'];
  const currentIndex = phases.indexOf(current);
  const stepIndex = phases.indexOf(phase);
  
  const isCompleted = stepIndex < currentIndex;
  const isActive = stepIndex === currentIndex;

  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center gap-2 group"
    >
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
        isCompleted ? "bg-indigo-600 border-indigo-600 text-white" :
        isActive ? "bg-white border-indigo-600 text-indigo-600 shadow-lg shadow-indigo-100" :
        "bg-white border-gray-200 text-gray-400 group-hover:border-indigo-300"
      )}>
        {isCompleted ? <CheckSquare size={14} /> : <span className="text-xs font-bold">{stepIndex + 1}</span>}
      </div>
      <span className={cn(
        "text-[10px] font-bold uppercase tracking-widest transition-colors",
        isActive ? "text-indigo-600" : "text-gray-400 group-hover:text-gray-600"
      )}>
        {phase}
      </span>
    </button>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
        active ? "bg-indigo-50 text-indigo-600" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string, icon: React.ReactNode, trend: string }) {
  return (
    <div className="bg-white border border-[#E5E7EB] p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className="p-2 bg-gray-50 rounded-lg">{icon}</div>
        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{trend}</span>
      </div>
      <h3 className="text-gray-500 text-sm font-medium">{title}</h3>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}

function ProjectCard({ project, onClick }: { project: Project, onClick: () => void }) {
  return (
    <div 
      onClick={onClick}
      className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
          <BarChart3 size={20} />
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={cn(
            "text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full",
            project.status === 'active' ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-500"
          )}>
            {project.status}
          </span>
          <span className="text-[9px] uppercase tracking-tighter font-medium text-gray-400">
            {project.sdlc_phase}
          </span>
        </div>
      </div>
      <h3 className="font-bold text-lg mb-1 group-hover:text-indigo-600 transition-colors">{project.name}</h3>
      <p className="text-gray-500 text-sm line-clamp-2 mb-4">{project.description}</p>
      
      <div className="flex items-center justify-between pt-4 border-t border-gray-50">
        <div className="flex -space-x-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="w-6 h-6 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-[10px] font-bold">
              {String.fromCharCode(64 + i)}
            </div>
          ))}
          <div className="w-6 h-6 rounded-full bg-indigo-50 border-2 border-white flex items-center justify-center text-[10px] font-bold text-indigo-600">
            +2
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Calendar size={12} />
          <span>Feb 23</span>
        </div>
      </div>
    </div>
  );
}

function AiActionBtn({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50/50 transition-all text-sm font-medium group"
    >
      <div className="text-gray-400 group-hover:text-indigo-600 transition-colors">{icon}</div>
      {label}
    </button>
  );
}

function DocCategoryItem({ label, count, active }: { label: string, count: number, active?: boolean }) {
  return (
    <div className={cn(
      "flex items-center justify-between p-2 rounded-lg text-sm cursor-pointer transition-colors",
      active ? "bg-indigo-50 text-indigo-600 font-medium" : "text-gray-600 hover:bg-gray-50"
    )}>
      <span>{label}</span>
      <span className="text-xs opacity-60">{count}</span>
    </div>
  );
}

function DocRow({ name, project, type, date }: { name: string, project: string, type: string, date: string }) {
  return (
    <tr className="hover:bg-gray-50 transition-colors cursor-pointer group">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <FileText size={18} className="text-gray-400 group-hover:text-indigo-600" />
          <span className="font-medium">{name}</span>
        </div>
      </td>
      <td className="px-6 py-4 text-gray-500">{project}</td>
      <td className="px-6 py-4">
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-gray-100 rounded text-gray-600">{type}</span>
      </td>
      <td className="px-6 py-4 text-gray-400">{date}</td>
      <td className="px-6 py-4 text-right">
        <button className="p-1 text-gray-400 hover:text-gray-600">
          <MoreVertical size={16} />
        </button>
      </td>
    </tr>
  );
}

function TaskColumn({ title, count, color }: { title: string, count: number, color: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={cn("w-2 h-2 rounded-full", color)}></div>
          <h3 className="font-semibold text-sm">{title}</h3>
          <span className="text-xs text-gray-400 font-normal">({count})</span>
        </div>
        <button className="p-1 text-gray-400 hover:bg-gray-100 rounded">
          <Plus size={14} />
        </button>
      </div>
      <div className="space-y-3">
        {[1, 2].map(i => (
          <div key={i} className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <h4 className="text-sm font-medium mb-2">Sample Task {i}</h4>
            <div className="flex items-center justify-between">
              <div className="flex -space-x-1">
                <div className="w-5 h-5 rounded-full bg-gray-200 border border-white"></div>
              </div>
              <span className="text-[10px] font-bold text-gray-400">FEB 25</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportItem({ title, date, type }: { title: string, date: string, type: string }) {
  return (
    <div className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center text-gray-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
          <BarChart3 size={20} />
        </div>
        <div>
          <h4 className="font-medium text-sm">{title}</h4>
          <p className="text-xs text-gray-400">{date} • {type}</p>
        </div>
      </div>
      <ChevronRight size={18} className="text-gray-300 group-hover:text-indigo-600" />
    </div>
  );
}

function AiChatWindow() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
    { role: 'assistant', content: "Hello! I'm your DevSync AI assistant. How can I help you manage your project today?" }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setInput("");
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsTyping(true);

    try {
      // Simple chat integration using Gemini
      const response = await geminiService.generatePRD(`Answer this project management question: ${userMsg}`);
      setMessages(prev => [...prev, { role: 'assistant', content: response || "I'm sorry, I couldn't process that." }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Error connecting to AI." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="w-96 h-[500px] bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col mb-4 overflow-hidden"
          >
            <div className="p-4 bg-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={18} />
                <span className="font-bold">DevSync AI Assistant</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white">
                <ChevronRight className="rotate-90" size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((msg, i) => (
                <div key={i} className={cn(
                  "max-w-[80%] p-3 rounded-2xl text-sm shadow-sm",
                  msg.role === 'user' ? "ml-auto bg-indigo-600 text-white" : "mr-auto bg-white text-gray-800"
                )}>
                  {msg.content}
                </div>
              ))}
              {isTyping && (
                <div className="mr-auto bg-white text-gray-400 p-3 rounded-2xl text-xs flex items-center gap-2">
                  <Loader2 size={12} className="animate-spin" />
                  AI is thinking...
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100 flex gap-2">
              <input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask me anything..." 
                className="flex-1 px-4 py-2 bg-gray-100 border-none rounded-full text-sm focus:ring-2 focus:ring-indigo-500/20"
              />
              <button 
                onClick={handleSend}
                className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center hover:bg-indigo-700 transition-colors"
              >
                <Send size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform active:scale-95"
      >
        {isOpen ? <MessageSquare size={24} /> : <Sparkles size={24} />}
      </button>
    </div>
  );
}
