import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ProjectInsight {
  risks: string[];
  recommendations: string[];
  summary: string;
}

export interface TaskExtraction {
  tasks: {
    title: string;
    description: string;
    priority: string;
  }[];
}

export const geminiService = {
  async generatePRD(prompt: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an expert Product Manager and Software Architect.
Your task is to convert the following description into a complete Product Requirements Document (PRD): "${prompt}".

The PRD must contain:
1. Product Overview (Name, Problem, Objectives, Target Users)
2. User Personas
3. User Stories (As a [user], I want [feature], so that [benefit])
4. Functional Requirements
5. Non-Functional Requirements (Performance, Security, Scalability, Reliability)
6. System Features and Scope (In scope, Out of scope)
7. Acceptance Criteria
8. Success Metrics / KPIs
9. Assumptions and Constraints
10. Risks and Dependencies

Use clear Markdown formatting with structured headings. Follow Agile best practices.`,
    });
    return response.text;
  },

  async extractTasksFromNotes(notes: string): Promise<TaskExtraction> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Extract actionable tasks from these meeting notes: ${notes}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ["low", "medium", "high"] },
                },
                required: ["title", "description", "priority"],
              },
            },
          },
          required: ["tasks"],
        },
      },
    });
    return JSON.parse(response.text || '{"tasks": []}');
  },

  async analyzeProjectHealth(projectData: any): Promise<ProjectInsight> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the health of this project and provide insights: ${JSON.stringify(projectData)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            risks: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            summary: { type: Type.STRING },
          },
          required: ["risks", "recommendations", "summary"],
        },
      },
    });
    return JSON.parse(response.text || '{"risks": [], "recommendations": [], "summary": "No data available"}');
  },

  async generateStatusReport(projectData: any, audience: 'stakeholder' | 'developer') {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: audience === 'stakeholder' 
        ? `You are an executive-level project reporting assistant.
Generate a high-level project status report for non-technical stakeholders based on this data: ${JSON.stringify(projectData)}.

The report must follow this format:
1. Executive Summary
2. Overall Project Status (On Track / At Risk / Delayed)
3. Key Achievements
4. Current Progress Against Milestones
5. Risks and Mitigation Plans
6. Budget or Resource Status (if provided)
7. Upcoming Deliverables
8. Key Decisions Needed from Stakeholders
9. Next Steps

Rules:
- Use non-technical language.
- Focus on impact and outcomes.
- Keep communication clear and concise.
- Highlight business value.`
        : `Generate a technical status report for developers based on this data: ${JSON.stringify(projectData)}.
Focus on tasks, blockers, and architecture. Use professional Markdown.`,
    });
    return response.text;
  },

  async generateExport(projectData: any, platform: 'jira' | 'trello' | 'github') {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Convert this project data into a format compatible with ${platform}: ${JSON.stringify(projectData)}.
      For Jira: Provide a JSON format that can be imported as issues.
      For Trello: Provide a JSON format for boards and cards.
      For GitHub: Provide a Markdown list of issues with descriptions and labels.`,
    });
    return response.text;
  },

  async generateSprintReport(sprintData: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an Agile Scrum reporting assistant.
Analyze the following sprint data and generate a clear sprint progress summary: ${JSON.stringify(sprintData)}.

The report must follow this format:
1. Sprint Overview
2. Completed Work
3. Work in Progress
4. Pending Items
5. Blockers and Issues
6. Team Velocity Analysis
7. Risks or Delays
8. Recommended Actions
9. Next Sprint Focus

Rules:
- Highlight progress clearly.
- Identify delays and bottlenecks.
- Provide actionable recommendations.
- Use concise professional reporting language.
- Never fabricate missing data.`,
    });
    return response.text;
  },

  async getPMInsights(projectData: any) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `As an IT Project Manager, analyze this project data and provide 3 key risks and 1 immediate action item: ${JSON.stringify(projectData)}`,
      });
      return response.text || "No insights generated.";
    } catch (error) {
      console.error("Gemini Service Error:", error);
      // FALLBACK: Return a graceful message instead of throwing an error that breaks the UI
      return "Insights are currently unavailable. Please check your network connection or API quota.";
    }
  }
};
