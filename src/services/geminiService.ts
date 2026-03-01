import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface LearningModule {
  id: string;
  title: string;
  description: string;
  estimatedTime: string;
  topics: string[];
  practicalTask: string;
}

export interface LearningPath {
  title: string;
  description: string;
  modules: LearningModule[];
  skillGapAnalysis: string;
}

export async function generateLearningPath(
  careerGoal: string,
  currentSkills: string,
  language: string = "English"
): Promise<LearningPath> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview", // Using a stable model
    contents: `Create a personalized learning path for a student who wants to become a ${careerGoal}. 
    Their current skills are: ${currentSkills}. 
    The response should be in ${language}.
    Focus on practical, industry-relevant skills.
    Include a brief skill-gap analysis.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          skillGapAnalysis: { type: Type.STRING },
          modules: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                estimatedTime: { type: Type.STRING },
                topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                practicalTask: { type: Type.STRING },
              },
              required: ["id", "title", "description", "estimatedTime", "topics", "practicalTask"],
            },
          },
        },
        required: ["title", "description", "skillGapAnalysis", "modules"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}

export async function getTutorFeedback(
  moduleTitle: string,
  taskDescription: string,
  userSubmission: string,
  language: string = "English"
): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are an AI Mentor. Provide constructive feedback on the following practical task submission.
    Module: ${moduleTitle}
    Task: ${taskDescription}
    User Submission: ${userSubmission}
    Respond in ${language}. Be encouraging and focus on industry standards.`,
  });

  return response.text || "No feedback available.";
}

export async function askMentor(
  question: string,
  context: string,
  language: string = "English"
): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are an AI Mentor. Answer the student's question based on the current context.
    Context: ${context}
    Question: ${question}
    Respond in ${language}.`,
  });

  return response.text || "I'm not sure how to answer that right now.";
}
