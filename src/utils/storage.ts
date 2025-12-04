import { FormData } from "@/types/questionnaire";

export interface StoredSubmission extends FormData {
  id: string;
  submittedAt: string;
  replied?: boolean;
  replyMessage?: string;
  repliedAt?: string;
}

const STORAGE_KEY = "anketa_submissions";

export const saveSubmission = (data: FormData): StoredSubmission => {
  const submission: StoredSubmission = {
    ...data,
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    submittedAt: new Date().toISOString(),
    replied: false,
  };

  const existing = getSubmissions();
  existing.push(submission);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));

  return submission;
};

export const getSubmissions = (): StoredSubmission[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading submissions:", error);
    return [];
  }
};

export const getSubmissionById = (id: string): StoredSubmission | null => {
  const submissions = getSubmissions();
  return submissions.find((s) => s.id === id) || null;
};

export const markAsReplied = (id: string, replyMessage: string): boolean => {
  try {
    const submissions = getSubmissions();
    const submission = submissions.find((s) => s.id === id);
    if (!submission) return false;

    submission.replied = true;
    submission.replyMessage = replyMessage;
    submission.repliedAt = new Date().toISOString();

    localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions));
    return true;
  } catch (error) {
    console.error("Error marking as replied:", error);
    return false;
  }
};

export const deleteSubmission = (id: string): boolean => {
  try {
    const submissions = getSubmissions();
    const filtered = submissions.filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error("Error deleting submission:", error);
    return false;
  }
};

export const clearAllSubmissions = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

