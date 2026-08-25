import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

export interface User {
  id: string;
  username: string;
  password: string;
  createdAt: string;
}

export interface Semester {
  id: string;
  name: string;
  userId: string;
  isArchived?: boolean;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  semesterId: string;
  teacherName?: string;
  createdAt: string;
}

export interface FileItem {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  checksum: string;
  isDeleted: boolean;
  deletedAt: string | null;
  subjectId: string;
  uploaderId: string;
  relatedFileId?: string | null;
  isLocked?: boolean;
  version?: number;
  isOfflineAvailable?: boolean;
  tags?: string[];
  createdAt: string;
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  subjectId: string;
  taskId?: string | null;
  category?: "WEBSITE" | "DRIVE" | "YOUTUBE" | "DOCS" | "CLASSROOM" | "OTHER";
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface NoteItem {
  id: string;
  userId: string;
  content: string;
  targetType?: "TASK" | "SUBJECT" | "FILE" | "GENERAL";
  targetId?: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  dueDate: string; // YYYY-MM-DD
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "PENDING" | "COMPLETED";
  completedAt: string | null;
  subjectId: string;
  userId: string;
  isPinned?: boolean;
  teacherName?: string;
  requiredFileTypes?: string[];
  reminderDays?: number[];
  progressPercent?: number;
  checklists?: ChecklistItem[];
  groupMembers?: string[];
  createdAt: string;
}

export interface ScheduleItem {
  id: string;
  dayOfWeek: "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat" | "Sabtu" | "Minggu";
  subjectId: string;
  userId: string;
  createdAt: string;
}

export interface ShareLinkItem {
  id: string;
  token: string;
  fileId: string;
  uploaderId: string;
  expiresAt: string | null; // ISO Date String or null
  isReadOnly: boolean;
  createdAt: string;
}

export interface UserSessionItem {
  id: string;
  userId: string;
  token: string;
  deviceName: string;
  ipAddress: string;
  lastActive: string;
}

export interface ActivityLogItem {
  id: string;
  userId: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface DatabaseSchema {
  users: User[];
  semesters: Semester[];
  subjects: Subject[];
  files: FileItem[];
  links: LinkItem[];
  tasks: TaskItem[];
  schedules: ScheduleItem[];
  recentFiles: any[];
  fileVersions: any[];
  notes: NoteItem[];
  shareLinks: ShareLinkItem[];
  sessions: UserSessionItem[];
  activityLogs: ActivityLogItem[];
}

const dataDir = join(process.cwd(), "data");
const dbPath = join(dataDir, "db.json");

function ensureDbExists() {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
  if (!existsSync(dbPath)) {
    const initialData: DatabaseSchema = {
      users: [],
      semesters: [],
      subjects: [],
      files: [],
      links: [],
      tasks: [],
      schedules: [],
      recentFiles: [],
      fileVersions: [],
      notes: [],
      shareLinks: [],
      sessions: [],
      activityLogs: [],
    };
    writeFileSync(dbPath, JSON.stringify(initialData, null, 2), "utf-8");
  }
}

export function readDb(): DatabaseSchema {
  ensureDbExists();
  try {
    const raw = readFileSync(dbPath, "utf-8");
    const data = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: data.users || [],
      semesters: data.semesters || [],
      subjects: data.subjects || [],
      files: data.files || [],
      links: data.links || [],
      tasks: data.tasks || [],
      schedules: data.schedules || [],
      recentFiles: data.recentFiles || [],
      fileVersions: data.fileVersions || [],
      notes: data.notes || [],
      shareLinks: data.shareLinks || [],
      sessions: data.sessions || [],
      activityLogs: data.activityLogs || [],
    };
  } catch {
    return {
      users: [],
      semesters: [],
      subjects: [],
      files: [],
      links: [],
      tasks: [],
      schedules: [],
      recentFiles: [],
      fileVersions: [],
      notes: [],
      shareLinks: [],
      sessions: [],
      activityLogs: [],
    };
  }
}

export function writeDb(data: DatabaseSchema): void {
  ensureDbExists();
  writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf-8");
}
