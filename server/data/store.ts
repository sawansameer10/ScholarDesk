import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { ALL_MANIT_SUBJECTS } from '../../src/data/curriculum';
import type {
  AssistantMode,
  BranchKey,
  ChatAttachmentMeta,
  ChatMessage,
  DashboardSummary,
  PaginatedMaterialsResponse,
  ResourceType,
  SavedSemesterGpa,
  StudyMaterial,
  Subject,
  User,
} from '../../src/types/portal';
import { calculateCgpa, getBranchForSemester } from '../../src/utils/sgpa';
import { isMongoConnected } from '../config/db';
import {
  BookmarkModel,
  ChatHistoryModel,
  RecentlyViewedModel,
  SemesterGpaModel,
  StudyMaterialModel,
  SubjectModel,
  UserModel,
} from '../models/schemas';
import { SEED_STUDY_MATERIALS } from './seedMaterials';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  semester: number;
  branch: BranchKey;
  targetSgpa: number;
  avatarUrl?: string;
  createdAt: string;
}

interface StoredMaterial extends Omit<StudyMaterial, 'isBookmarked'> {
  storedFileName?: string;
  contentText?: string;
}

interface StoredBookmark {
  id: string;
  userId: string;
  resourceId: string;
  createdAt: string;
}

interface StoredRecentView {
  userId: string;
  resourceId: string;
  viewedAt: string;
}

interface LocalDatabase {
  users: StoredUser[];
  subjects: Subject[];
  materials: StoredMaterial[];
  chats: ChatMessage[];
  bookmarks: StoredBookmark[];
  recentViews: StoredRecentView[];
  savedGpas: SavedSemesterGpa[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_FILE = path.join(DATA_DIR, 'portal-db.json');

let memoryDb: LocalDatabase | null = null;

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function createInitialSeedDb(): Promise<LocalDatabase> {
  const demoPasswordHash = await bcrypt.hash('Scholar123!', 10);
  const demoUserId = 'demo-student-manit-01';
  const now = Date.now();

  const materials: StoredMaterial[] = SEED_STUDY_MATERIALS.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    subjectId: m.subjectId,
    subjectName: m.subjectName,
    subjectCode: m.subjectCode,
    branch: m.branch,
    semester: m.semester,
    unit: m.unit,
    resourceType: m.resourceType,
    fileUrl: m.externalUrl ? m.externalUrl : `/api/materials/${m.id}/download`,
    fileName: m.externalUrl ? undefined : `${m.subjectCode}_${m.resourceType.replace(/\s+/g, '_')}.md`,
    mimeType: m.externalUrl ? undefined : 'text/markdown',
    fileSize: m.externalUrl ? undefined : Buffer.byteLength(m.contentText, 'utf8'),
    externalUrl: m.externalUrl,
    contentText: m.contentText,
    uploadedByName: m.uploadedByName,
    downloads: m.downloads,
    createdAt: new Date(now - m.daysAgo * 86400000).toISOString(),
  }));

  return {
    users: [
      {
        id: demoUserId,
        name: 'Sameer Sawan',
        email: 'student@manit.ac.in',
        passwordHash: demoPasswordHash,
        semester: 6,
        branch: 'CSE',
        targetSgpa: 9.5,
        createdAt: new Date(now - 30 * 86400000).toISOString(),
      },
    ],
    subjects: ALL_MANIT_SUBJECTS,
    materials,
    chats: [],
    bookmarks: [],
    recentViews: [
      { userId: demoUserId, resourceId: 'mat-cse-s4-toc-1', viewedAt: new Date(now - 1800000).toISOString() },
    ],
    savedGpas: [
      {
        id: 'gpa-seed-1',
        userId: demoUserId,
        branch: 'FIRSTYEAR',
        semester: 1,
        sgpa: 9.05,
        earnedCredits: 20,
        totalCredits: 20,
        grades: {
          'firstyear-s1-1': 9,
          'firstyear-s1-2': 10,
          'firstyear-s1-3': 8,
          'firstyear-s1-4': 9,
          'firstyear-s1-5': 9,
          'firstyear-s1-6': 9,
          'firstyear-s1-7': 10,
          'firstyear-s1-8': 8,
          'firstyear-s1-9': 10,
          'firstyear-s1-10': 10,
          'firstyear-s1-11': 9,
        },
        updatedAt: new Date(now - 180 * 86400000).toISOString(),
      },
      {
        id: 'gpa-seed-2',
        userId: demoUserId,
        branch: 'FIRSTYEAR',
        semester: 2,
        sgpa: 9.29,
        earnedCredits: 21,
        totalCredits: 21,
        grades: {
          'firstyear-s2-1': 10,
          'firstyear-s2-2': 9,
          'firstyear-s2-3': 9,
          'firstyear-s2-4': 9,
          'firstyear-s2-5': 10,
          'firstyear-s2-6': 9,
          'firstyear-s2-7': 9,
          'firstyear-s2-8': 9,
          'firstyear-s2-9': 9,
          'firstyear-s2-10': 9,
          'firstyear-s2-11': 9,
        },
        updatedAt: new Date(now - 120 * 86400000).toISOString(),
      },
      {
        id: 'gpa-seed-3',
        userId: demoUserId,
        branch: 'CSE',
        semester: 3,
        sgpa: 8.75,
        earnedCredits: 24,
        totalCredits: 24,
        grades: {
          'cse-s3-1': 9,
          'cse-s3-2': 8,
          'cse-s3-3': 9,
          'cse-s3-4': 9,
          'cse-s3-5': 9,
          'cse-s3-6': 7,
          'cse-s3-7': 10,
          'cse-s3-8': 8,
          'cse-s3-9': 10,
          'cse-s3-10': 10,
        },
        updatedAt: new Date(now - 60 * 86400000).toISOString(),
      },
      {
        id: 'gpa-seed-4',
        userId: demoUserId,
        branch: 'CSE',
        semester: 4,
        sgpa: 8.23,
        earnedCredits: 22,
        totalCredits: 22,
        grades: {
          'cse-s4-1': 9,
          'cse-s4-2': 9,
          'cse-s4-3': 7,
          'cse-s4-4': 7,
          'cse-s4-5': 7,
          'cse-s4-6': 9,
          'cse-s4-7': 10,
          'cse-s4-8': 9,
          'cse-s4-9': 9,
        },
        updatedAt: new Date(now - 30 * 86400000).toISOString(),
      },
    ],
  };
}

async function loadLocalDb(): Promise<LocalDatabase> {
  if (memoryDb) return memoryDb;
  ensureDir(DATA_DIR);
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as LocalDatabase;
      // Ensure subjects and seeded curriculum materials stay synced with official 2024 scheme updates
      parsed.subjects = ALL_MANIT_SUBJECTS;
      const seedById = new Map(SEED_STUDY_MATERIALS.map((m) => [m.id, m]));
      let dirty = false;
      parsed.materials = parsed.materials.map((m) => {
        const seed = seedById.get(m.id);
        if (seed && (m.subjectCode !== seed.subjectCode || m.subjectId !== seed.subjectId || m.subjectName !== seed.subjectName)) {
          dirty = true;
          return {
            ...m,
            subjectId: seed.subjectId,
            subjectName: seed.subjectName,
            subjectCode: seed.subjectCode,
            contentText: seed.contentText,
            externalUrl: seed.externalUrl ?? m.externalUrl,
          };
        }
        return m;
      });
      const existingIds = new Set(parsed.materials.map((m) => m.id));
      for (const s of SEED_STUDY_MATERIALS) {
        if (!existingIds.has(s.id)) {
          dirty = true;
          parsed.materials.unshift({
            id: s.id,
            title: s.title,
            description: s.description,
            subjectId: s.subjectId,
            subjectName: s.subjectName,
            subjectCode: s.subjectCode,
            branch: s.branch,
            semester: s.semester,
            unit: s.unit,
            resourceType: s.resourceType,
            fileUrl: s.externalUrl ?? `/api/materials/${s.id}/download`,
            externalUrl: s.externalUrl,
            uploadedByName: s.uploadedByName,
            downloads: s.downloads,
            createdAt: new Date(Date.now() - s.daysAgo * 86400000).toISOString(),
            contentText: s.contentText,
          });
        }
      }
      // Sync demo student account to Sameer Sawan using sawansameer31@gmail.com data if still on legacy seed
      const demoIdx = parsed.users.findIndex((u) => u.id === 'demo-student-manit-01');
      if (demoIdx !== -1 && parsed.users[demoIdx].name === 'Aarav Sharma') {
        dirty = true;
        const source = parsed.users.find((u) => u.email.toLowerCase() === 'sawansameer31@gmail.com');
        parsed.users[demoIdx] = {
          ...parsed.users[demoIdx],
          name: source?.name ?? 'Sameer Sawan',
          branch: source?.branch ?? 'CSE',
          semester: source?.semester ?? 6,
          targetSgpa: source?.targetSgpa ?? 9.5,
        };
        const sourceId = source?.id;
        parsed.bookmarks = parsed.bookmarks.filter((b) => b.userId !== 'demo-student-manit-01');
        parsed.chats = parsed.chats.filter((c) => c.userId !== 'demo-student-manit-01');
        parsed.recentViews = parsed.recentViews.filter((r) => r.userId !== 'demo-student-manit-01');
        parsed.savedGpas = parsed.savedGpas.filter((g) => g.userId !== 'demo-student-manit-01');
        if (sourceId) {
          for (const b of parsed.bookmarks.filter((x) => x.userId === sourceId)) {
            parsed.bookmarks.push({ ...b, id: `demo-${b.id}`, userId: 'demo-student-manit-01' });
          }
          for (const c of parsed.chats.filter((x) => x.userId === sourceId)) {
            parsed.chats.push({ ...c, id: `demo-${c.id}`, userId: 'demo-student-manit-01' });
          }
          for (const r of parsed.recentViews.filter((x) => x.userId === sourceId)) {
            parsed.recentViews.push({ ...r, userId: 'demo-student-manit-01' });
          }
          for (const g of parsed.savedGpas.filter((x) => x.userId === sourceId)) {
            parsed.savedGpas.push({
              ...g,
              id: `demo-gpa-s${g.semester}`,
              userId: 'demo-student-manit-01',
              grades: { ...g.grades },
            });
          }
        }
      }
      if (dirty) {
        saveLocalDb(parsed);
      }
      memoryDb = parsed;
      return parsed;
    } catch {
      // Regenerate cleanly if corrupted
    }
  }
  const initial = await createInitialSeedDb();
  memoryDb = initial;
  saveLocalDb(initial);
  return initial;
}

function saveLocalDb(db: LocalDatabase) {
  ensureDir(DATA_DIR);
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function sanitizeUser(u: StoredUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    semester: u.semester,
    branch: u.branch,
    targetSgpa: u.targetSgpa,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
  };
}

export async function initializeStore(): Promise<void> {
  if (isMongoConnected()) {
    // 1. Ensure all official curriculum subjects exist and stay synced
    await SubjectModel.bulkWrite(
      ALL_MANIT_SUBJECTS.map((s) => ({
        updateOne: {
          filter: { slugId: s.id },
          update: {
            $set: {
              name: s.name,
              code: s.code,
              branch: s.branch,
              semester: s.semester,
              credit: s.credit,
              ltp: s.ltp,
              note: s.note,
              category: s.category,
              description: s.description,
              syllabus: s.syllabus,
            },
            $setOnInsert: { slugId: s.id },
          },
          upsert: true,
        },
      }))
    );

    // 2. Seed study materials if missing (matched by title + subjectId to avoid duplicates)
    const now = Date.now();
    for (const m of SEED_STUDY_MATERIALS) {
      await StudyMaterialModel.updateOne(
        { title: m.title, subjectId: m.subjectId },
        {
          $set: {
            subjectName: m.subjectName,
            subjectCode: m.subjectCode,
            contentText: m.contentText,
            ...(m.externalUrl ? { externalUrl: m.externalUrl, fileUrl: m.externalUrl } : {}),
          },
          $setOnInsert: {
            title: m.title,
            description: m.description,
            subjectId: m.subjectId,
            branch: m.branch,
            semester: m.semester,
            unit: m.unit,
            resourceType: m.resourceType,
            ...(!m.externalUrl ? { fileUrl: '' } : {}),
            uploadedByName: m.uploadedByName,
            downloads: m.downloads,
            createdAt: new Date(now - m.daysAgo * 86400000),
          },
        },
        { upsert: true }
      );
    }

    // 3. Migrate existing local portal-db.json accounts and records into MongoDB Atlas if present
    const localDb = fs.existsSync(DB_FILE)
      ? (() => {
          try {
            return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as LocalDatabase;
          } catch {
            return null;
          }
        })()
      : null;

    if (localDb) {
      const idMap = new Map<string, string>();
      for (const u of localDb.users) {
        const email = u.email.trim().toLowerCase();
        const existing = await UserModel.findOne({ email });
        if (existing) {
          idMap.set(u.id, existing._id.toString());
        } else {
          const created = await UserModel.create({
            name: u.name,
            email,
            passwordHash: u.passwordHash,
            semester: u.semester,
            branch: u.branch,
            targetSgpa: u.targetSgpa,
          });
          idMap.set(u.id, created._id.toString());
        }
      }

      for (const g of localDb.savedGpas ?? []) {
        const mongoUserId = idMap.get(g.userId);
        if (!mongoUserId) continue;
        await SemesterGpaModel.updateOne(
          { userId: mongoUserId, branch: g.branch, semester: g.semester },
          {
            $setOnInsert: {
              userId: mongoUserId,
              branch: g.branch,
              semester: g.semester,
              sgpa: g.sgpa,
              earnedCredits: g.earnedCredits,
              totalCredits: g.totalCredits,
              grades: g.grades ?? {},
            },
          },
          { upsert: true }
        );
      }

      for (const b of localDb.bookmarks ?? []) {
        const mongoUserId = idMap.get(b.userId);
        if (!mongoUserId) continue;
        await BookmarkModel.updateOne(
          { userId: mongoUserId, resourceId: b.resourceId },
          { $setOnInsert: { userId: mongoUserId, resourceId: b.resourceId } },
          { upsert: true }
        );
      }

      for (const r of localDb.recentViews ?? []) {
        const mongoUserId = idMap.get(r.userId);
        if (!mongoUserId) continue;
        await RecentlyViewedModel.updateOne(
          { userId: mongoUserId, resourceId: r.resourceId },
          {
            $setOnInsert: {
              userId: mongoUserId,
              resourceId: r.resourceId,
              viewedAt: new Date(r.viewedAt),
            },
          },
          { upsert: true }
        );
      }
    }

    // Ensure demo student account exists in Atlas even when no local DB file exists
    const existingDemo = await UserModel.findOne({ email: 'student@manit.ac.in' });
    if (!existingDemo) {
      const passwordHash = await bcrypt.hash('Scholar123!', 10);
      await UserModel.create({
        name: 'Sameer Sawan',
        email: 'student@manit.ac.in',
        passwordHash,
        semester: 6,
        branch: 'CSE',
        targetSgpa: 9.5,
      });
    }
    return;
  }

  await loadLocalDb();
}

/* ================= USERS ================= */

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  if (isMongoConnected()) {
    const doc = await UserModel.findOne({ email: normalized }).lean<{
      _id: { toString(): string };
      name: string;
      email: string;
      passwordHash: string;
      semester: number;
      branch: BranchKey;
      targetSgpa: number;
      avatarUrl?: string;
      createdAt?: Date;
    }>();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      semester: doc.semester,
      branch: doc.branch,
      targetSgpa: doc.targetSgpa ?? 8.5,
      avatarUrl: doc.avatarUrl,
      createdAt: (doc.createdAt ?? new Date()).toISOString(),
    };
  }
  const db = await loadLocalDb();
  return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function findUserById(id: string): Promise<User | null> {
  if (isMongoConnected()) {
    const doc = await UserModel.findById(id).lean<{
      _id: { toString(): string };
      name: string;
      email: string;
      semester: number;
      branch: BranchKey;
      targetSgpa: number;
      avatarUrl?: string;
      createdAt?: Date;
    }>();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      semester: doc.semester,
      branch: doc.branch,
      targetSgpa: doc.targetSgpa ?? 8.5,
      avatarUrl: doc.avatarUrl,
      createdAt: (doc.createdAt ?? new Date()).toISOString(),
    };
  }
  const db = await loadLocalDb();
  const found = db.users.find((u) => u.id === id);
  return found ? sanitizeUser(found) : null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  semester: number;
  branch: BranchKey;
  targetSgpa?: number;
}): Promise<User> {
  const email = input.email.trim().toLowerCase();
  const resolvedBranch = getBranchForSemester(input.branch, input.semester);

  if (isMongoConnected()) {
    const doc = await UserModel.create({
      name: input.name.trim(),
      email,
      passwordHash: input.passwordHash,
      semester: input.semester,
      branch: resolvedBranch,
      targetSgpa: input.targetSgpa ?? 8.5,
      avatarUrl: '/src/assets/images/avatar_student_default_1797950047741.jpg',
    });
    return {
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      semester: doc.semester,
      branch: doc.branch as BranchKey,
      targetSgpa: doc.targetSgpa ?? 8.5,
      avatarUrl: doc.avatarUrl,
      createdAt: doc.createdAt.toISOString(),
    };
  }

  const db = await loadLocalDb();
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email,
    passwordHash: input.passwordHash,
    semester: input.semester,
    branch: resolvedBranch,
    targetSgpa: input.targetSgpa ?? 8.5,
    avatarUrl: '/src/assets/images/avatar_student_default_1797950047741.jpg',
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  saveLocalDb(db);
  return sanitizeUser(newUser);
}

export async function updateUserProfile(
  id: string,
  updates: { name?: string; semester?: number; branch?: BranchKey; targetSgpa?: number }
): Promise<User | null> {
  if (isMongoConnected()) {
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    ).lean<{
      _id: { toString(): string };
      name: string;
      email: string;
      semester: number;
      branch: BranchKey;
      targetSgpa: number;
      avatarUrl?: string;
      createdAt?: Date;
    }>();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      semester: doc.semester,
      branch: doc.branch,
      targetSgpa: doc.targetSgpa ?? 8.5,
      avatarUrl: doc.avatarUrl,
      createdAt: (doc.createdAt ?? new Date()).toISOString(),
    };
  }

  const db = await loadLocalDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) return null;
  if (updates.name !== undefined) user.name = updates.name.trim();
  if (updates.semester !== undefined) user.semester = updates.semester;
  if (updates.branch !== undefined) user.branch = updates.branch;
  if (updates.targetSgpa !== undefined) user.targetSgpa = updates.targetSgpa;
  saveLocalDb(db);
  return sanitizeUser(user);
}

/* ================= SUBJECTS ================= */

export async function listSubjects(filter: {
  branch?: BranchKey;
  semester?: number;
  search?: string;
}): Promise<Subject[]> {
  let subjects = ALL_MANIT_SUBJECTS;
  if (filter.semester) {
    const resolvedBranch = filter.branch
      ? getBranchForSemester(filter.branch, filter.semester)
      : filter.semester <= 2
      ? 'FIRSTYEAR'
      : undefined;
    subjects = subjects.filter((s) => s.semester === filter.semester);
    if (resolvedBranch) {
      subjects = subjects.filter((s) => s.branch === resolvedBranch);
    }
  } else if (filter.branch) {
    subjects = subjects.filter((s) => s.branch === filter.branch);
  }
  if (filter.search?.trim()) {
    const q = filter.search.trim().toLowerCase();
    subjects = subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.syllabus.some(
          (u) =>
            u.title.toLowerCase().includes(q) ||
            u.topics.some((t) => t.toLowerCase().includes(q))
        )
    );
  }
  return subjects;
}

export async function getSubjectById(id: string): Promise<Subject | null> {
  return ALL_MANIT_SUBJECTS.find((s) => s.id === id) ?? null;
}

/* ================= BOOKMARKS ================= */

export async function getUserBookmarkIds(userId: string): Promise<Set<string>> {
  if (isMongoConnected()) {
    const rows = await BookmarkModel.find({ userId }).lean<Array<{ resourceId: string }>>();
    return new Set(rows.map((r) => r.resourceId));
  }
  const db = await loadLocalDb();
  return new Set(db.bookmarks.filter((b) => b.userId === userId).map((b) => b.resourceId));
}

export async function toggleBookmark(userId: string, resourceId: string): Promise<boolean> {
  if (isMongoConnected()) {
    const existing = await BookmarkModel.findOne({ userId, resourceId });
    if (existing) {
      await BookmarkModel.deleteOne({ _id: existing._id });
      return false;
    }
    await BookmarkModel.create({ userId, resourceId });
    return true;
  }
  const db = await loadLocalDb();
  const idx = db.bookmarks.findIndex((b) => b.userId === userId && b.resourceId === resourceId);
  if (idx >= 0) {
    db.bookmarks.splice(idx, 1);
    saveLocalDb(db);
    return false;
  }
  db.bookmarks.push({
    id: crypto.randomUUID(),
    userId,
    resourceId,
    createdAt: new Date().toISOString(),
  });
  saveLocalDb(db);
  return true;
}

/* ================= RECENT VIEWS ================= */

export async function recordMaterialView(userId: string, resourceId: string): Promise<void> {
  if (isMongoConnected()) {
    await RecentlyViewedModel.findOneAndUpdate(
      { userId, resourceId },
      { $set: { viewedAt: new Date() } },
      { upsert: true }
    );
    return;
  }
  const db = await loadLocalDb();
  const existing = db.recentViews.find((v) => v.userId === userId && v.resourceId === resourceId);
  if (existing) {
    existing.viewedAt = new Date().toISOString();
  } else {
    db.recentViews.unshift({
      userId,
      resourceId,
      viewedAt: new Date().toISOString(),
    });
  }
  db.recentViews.sort((a, b) => b.viewedAt.localeCompare(a.viewedAt));
  // Keep latest 50 per user
  const userCount = db.recentViews.filter((v) => v.userId === userId);
  if (userCount.length > 50) {
    const keepIds = new Set(userCount.slice(0, 50).map((v) => v.resourceId));
    db.recentViews = db.recentViews.filter((v) => v.userId !== userId || keepIds.has(v.resourceId));
  }
  saveLocalDb(db);
}

/* ================= STUDY MATERIALS ================= */

export interface MaterialFilter {
  branch?: BranchKey;
  semester?: number;
  subjectId?: string;
  unit?: number;
  resourceType?: ResourceType;
  search?: string;
  bookmarkedOnly?: boolean;
  page?: number;
  limit?: number;
}

export async function listMaterials(
  userId: string,
  filter: MaterialFilter
): Promise<PaginatedMaterialsResponse> {
  const bookmarkIds = await getUserBookmarkIds(userId);
  const page = Math.max(1, filter.page ?? 1);
  const limit = Math.max(1, Math.min(50, filter.limit ?? 12));

  let all: StoredMaterial[] = [];

  if (isMongoConnected()) {
    const docs = await StudyMaterialModel.find({}).sort({ createdAt: -1 }).lean();
    all = docs.map((d) => ({
      id: String(d._id),
      title: String(d.title),
      description: String(d.description ?? ''),
      subjectId: String(d.subjectId),
      subjectName: String(d.subjectName),
      subjectCode: String(d.subjectCode),
      branch: d.branch as BranchKey,
      semester: Number(d.semester),
      unit: Number(d.unit),
      resourceType: d.resourceType as ResourceType,
      fileUrl: String(d.fileUrl || `/api/materials/${String(d._id)}/download`),
      fileName: d.fileName ? String(d.fileName) : undefined,
      storedFileName: d.storedFileName ? String(d.storedFileName) : undefined,
      fileSize: typeof d.fileSize === 'number' ? d.fileSize : undefined,
      mimeType: d.mimeType ? String(d.mimeType) : undefined,
      externalUrl: d.externalUrl ? String(d.externalUrl) : undefined,
      contentText: d.contentText ? String(d.contentText) : undefined,
      uploadedByName: String(d.uploadedByName ?? 'Faculty Archive'),
      uploadedById: d.uploadedById ? String(d.uploadedById) : undefined,
      downloads: Number(d.downloads ?? 0),
      createdAt: (d.createdAt instanceof Date ? d.createdAt : new Date()).toISOString(),
    }));
  } else {
    const db = await loadLocalDb();
    all = [...db.materials].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  let filtered = all;
  if (filter.semester) {
    filtered = filtered.filter((m) => m.semester === filter.semester);
  }
  if (filter.branch) {
    const resolvedBranch = filter.semester
      ? getBranchForSemester(filter.branch, filter.semester)
      : filter.branch;
    filtered = filtered.filter((m) => m.branch === resolvedBranch);
  }
  if (filter.subjectId) {
    filtered = filtered.filter((m) => m.subjectId === filter.subjectId);
  }
  if (filter.unit !== undefined && filter.unit > 0) {
    filtered = filtered.filter((m) => m.unit === filter.unit);
  }
  if (filter.resourceType) {
    filtered = filtered.filter((m) => m.resourceType === filter.resourceType);
  }
  if (filter.bookmarkedOnly) {
    filtered = filtered.filter((m) => bookmarkIds.has(m.id));
  }
  if (filter.search?.trim()) {
    const q = filter.search.trim().toLowerCase();
    filtered = filtered.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.subjectName.toLowerCase().includes(q) ||
        m.subjectCode.toLowerCase().includes(q) ||
        m.resourceType.toLowerCase().includes(q)
    );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const slice = filtered.slice((page - 1) * limit, page * limit);

  return {
    items: slice.map(({ storedFileName: _sf, contentText: _ct, ...rest }) => ({
      ...rest,
      isBookmarked: bookmarkIds.has(rest.id),
    })),
    total,
    page,
    limit,
    totalPages,
  };
}

export async function getMaterialById(
  id: string,
  userId?: string
): Promise<(StudyMaterial & { storedFileName?: string; contentText?: string }) | null> {
  const bookmarkIds = userId ? await getUserBookmarkIds(userId) : new Set<string>();

  if (isMongoConnected()) {
    const d = await StudyMaterialModel.findById(id).lean();
    if (!d) return null;
    return {
      id: String(d._id),
      title: String(d.title),
      description: String(d.description ?? ''),
      subjectId: String(d.subjectId),
      subjectName: String(d.subjectName),
      subjectCode: String(d.subjectCode),
      branch: d.branch as BranchKey,
      semester: Number(d.semester),
      unit: Number(d.unit),
      resourceType: d.resourceType as ResourceType,
      fileUrl: String(d.fileUrl || `/api/materials/${String(d._id)}/download`),
      fileName: d.fileName ? String(d.fileName) : undefined,
      storedFileName: d.storedFileName ? String(d.storedFileName) : undefined,
      fileSize: typeof d.fileSize === 'number' ? d.fileSize : undefined,
      mimeType: d.mimeType ? String(d.mimeType) : undefined,
      externalUrl: d.externalUrl ? String(d.externalUrl) : undefined,
      contentText: d.contentText ? String(d.contentText) : undefined,
      uploadedByName: String(d.uploadedByName ?? 'Faculty Archive'),
      uploadedById: d.uploadedById ? String(d.uploadedById) : undefined,
      downloads: Number(d.downloads ?? 0),
      createdAt: (d.createdAt instanceof Date ? d.createdAt : new Date()).toISOString(),
      isBookmarked: bookmarkIds.has(String(d._id)),
    };
  }

  const db = await loadLocalDb();
  const found = db.materials.find((m) => m.id === id);
  if (!found) return null;
  return { ...found, isBookmarked: bookmarkIds.has(found.id) };
}

export async function createMaterial(input: {
  title: string;
  description: string;
  subject: Subject;
  unit: number;
  resourceType: ResourceType;
  externalUrl?: string;
  fileName?: string;
  storedFileName?: string;
  fileSize?: number;
  mimeType?: string;
  contentText?: string;
  uploadedById: string;
  uploadedByName: string;
}): Promise<StudyMaterial> {
  if (isMongoConnected()) {
    const doc = await StudyMaterialModel.create({
      title: input.title,
      description: input.description,
      subjectId: input.subject.id,
      subjectName: input.subject.name,
      subjectCode: input.subject.code,
      branch: input.subject.branch,
      semester: input.subject.semester,
      unit: input.unit,
      resourceType: input.resourceType,
      fileUrl: input.externalUrl || '',
      externalUrl: input.externalUrl,
      fileName: input.fileName,
      storedFileName: input.storedFileName,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      contentText: input.contentText,
      uploadedByName: input.uploadedByName,
      downloads: 0,
    });
    const id = doc._id.toString();
    if (!input.externalUrl) {
      doc.fileUrl = `/api/materials/${id}/download`;
      await doc.save();
    }
    return {
      id,
      title: doc.title,
      description: doc.description,
      subjectId: doc.subjectId,
      subjectName: doc.subjectName,
      subjectCode: doc.subjectCode,
      branch: doc.branch as BranchKey,
      semester: doc.semester,
      unit: doc.unit,
      resourceType: doc.resourceType as ResourceType,
      fileUrl: doc.fileUrl,
      externalUrl: doc.externalUrl,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      uploadedByName: doc.uploadedByName,
      uploadedById: input.uploadedById,
      downloads: 0,
      createdAt: doc.createdAt.toISOString(),
      isBookmarked: false,
    };
  }

  const db = await loadLocalDb();
  const id = `mat-${crypto.randomUUID().slice(0, 8)}`;
  const item: StoredMaterial = {
    id,
    title: input.title,
    description: input.description,
    subjectId: input.subject.id,
    subjectName: input.subject.name,
    subjectCode: input.subject.code,
    branch: input.subject.branch,
    semester: input.subject.semester,
    unit: input.unit,
    resourceType: input.resourceType,
    fileUrl: input.externalUrl ? input.externalUrl : `/api/materials/${id}/download`,
    externalUrl: input.externalUrl,
    fileName: input.fileName,
    storedFileName: input.storedFileName,
    fileSize: input.fileSize,
    mimeType: input.mimeType,
    contentText: input.contentText,
    uploadedById: input.uploadedById,
    uploadedByName: input.uploadedByName,
    downloads: 0,
    createdAt: new Date().toISOString(),
  };
  db.materials.unshift(item);
  saveLocalDb(db);
  const { storedFileName: _sf, contentText: _ct, ...pub } = item;
  return { ...pub, isBookmarked: false };
}

export async function incrementDownload(id: string): Promise<void> {
  if (isMongoConnected()) {
    await StudyMaterialModel.findByIdAndUpdate(id, { $inc: { downloads: 1 } });
    return;
  }
  const db = await loadLocalDb();
  const found = db.materials.find((m) => m.id === id);
  if (found) {
    found.downloads += 1;
    saveLocalDb(db);
  }
}

export async function deleteMaterial(id: string, requesterId: string): Promise<{ ok: boolean; status: number; message: string; storedFileName?: string }> {
  if (isMongoConnected()) {
    const doc = await StudyMaterialModel.findById(id);
    if (!doc) return { ok: false, status: 404, message: 'Material not found.' };
    if (doc.uploadedById && String(doc.uploadedById) !== requesterId) {
      return { ok: false, status: 403, message: 'You can only delete materials you uploaded.' };
    }
    const storedFileName = doc.storedFileName ? String(doc.storedFileName) : undefined;
    await StudyMaterialModel.deleteOne({ _id: id });
    await BookmarkModel.deleteMany({ resourceId: id });
    return { ok: true, status: 200, message: 'Deleted.', storedFileName };
  }

  const db = await loadLocalDb();
  const idx = db.materials.findIndex((m) => m.id === id);
  if (idx === -1) return { ok: false, status: 404, message: 'Material not found.' };
  const target = db.materials[idx];
  if (target.uploadedById && target.uploadedById !== requesterId) {
    return { ok: false, status: 403, message: 'You can only delete materials you uploaded.' };
  }
  const storedFileName = target.storedFileName;
  db.materials.splice(idx, 1);
  db.bookmarks = db.bookmarks.filter((b) => b.resourceId !== id);
  db.recentViews = db.recentViews.filter((v) => v.resourceId !== id);
  saveLocalDb(db);
  return { ok: true, status: 200, message: 'Deleted.', storedFileName };
}

/* ================= CHAT HISTORY ================= */

export async function listUserChats(userId: string, limit = 50): Promise<ChatMessage[]> {
  if (isMongoConnected()) {
    const docs = await ChatHistoryModel.find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
    return docs.reverse().map((d) => ({
      id: String(d._id),
      userId: String(d.userId),
      sessionId: String(d.sessionId),
      question: String(d.question),
      response: String(d.response),
      mode: (d.mode as AssistantMode) ?? 'general',
      subjectContext: d.subjectContext ? String(d.subjectContext) : undefined,
      attachment: d.attachment
        ? {
            name: String((d.attachment as { name?: string }).name ?? ''),
            mimeType: String((d.attachment as { mimeType?: string }).mimeType ?? ''),
            size: Number((d.attachment as { size?: number }).size ?? 0),
          }
        : undefined,
      isAcademic: Boolean(d.isAcademic ?? true),
      timestamp: (d.timestamp instanceof Date ? d.timestamp : new Date()).toISOString(),
    }));
  }
  const db = await loadLocalDb();
  return db.chats
    .filter((c) => c.userId === userId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .slice(-limit);
}

export async function saveChatEntry(input: {
  userId: string;
  sessionId: string;
  question: string;
  response: string;
  mode: AssistantMode;
  subjectContext?: string;
  attachment?: ChatAttachmentMeta;
  isAcademic: boolean;
}): Promise<ChatMessage> {
  if (isMongoConnected()) {
    const doc = await ChatHistoryModel.create(input);
    return {
      id: doc._id.toString(),
      userId: doc.userId,
      sessionId: doc.sessionId,
      question: doc.question,
      response: doc.response,
      mode: doc.mode as AssistantMode,
      subjectContext: doc.subjectContext,
      attachment: doc.attachment
        ? {
            name: String(doc.attachment.name ?? ''),
            mimeType: String(doc.attachment.mimeType ?? ''),
            size: Number(doc.attachment.size ?? 0),
          }
        : undefined,
      isAcademic: doc.isAcademic,
      timestamp: (doc.timestamp instanceof Date ? doc.timestamp : new Date()).toISOString(),
    };
  }
  const db = await loadLocalDb();
  const entry: ChatMessage = {
    id: crypto.randomUUID(),
    ...input,
    timestamp: new Date().toISOString(),
  };
  db.chats.push(entry);
  saveLocalDb(db);
  return entry;
}

export async function clearUserChats(userId: string): Promise<void> {
  if (isMongoConnected()) {
    await ChatHistoryModel.deleteMany({ userId });
    return;
  }
  const db = await loadLocalDb();
  db.chats = db.chats.filter((c) => c.userId !== userId);
  saveLocalDb(db);
}

/* ================= SAVED SEMESTER GPAS ================= */

export async function listUserGpas(userId: string): Promise<SavedSemesterGpa[]> {
  if (isMongoConnected()) {
    const docs = await SemesterGpaModel.find({ userId }).sort({ semester: 1 }).lean();
    return docs.map((d) => ({
      id: String(d._id),
      userId: String(d.userId),
      branch: d.branch as BranchKey,
      semester: Number(d.semester),
      sgpa: Number(d.sgpa),
      earnedCredits: Number(d.earnedCredits),
      totalCredits: Number(d.totalCredits),
      grades: (d.grades as Record<string, number>) ?? {},
      updatedAt: (d.updatedAt instanceof Date ? d.updatedAt : new Date()).toISOString(),
    }));
  }
  const db = await loadLocalDb();
  return db.savedGpas
    .filter((g) => g.userId === userId)
    .sort((a, b) => a.semester - b.semester);
}

export async function upsertUserGpa(input: {
  userId: string;
  branch: BranchKey;
  semester: number;
  sgpa: number;
  earnedCredits: number;
  totalCredits: number;
  grades: Record<string, number>;
}): Promise<SavedSemesterGpa> {
  if (isMongoConnected()) {
    const doc = await SemesterGpaModel.findOneAndUpdate(
      { userId: input.userId, branch: input.branch, semester: input.semester },
      { $set: input },
      { upsert: true, new: true }
    );
    return {
      id: doc._id.toString(),
      userId: doc.userId,
      branch: doc.branch as BranchKey,
      semester: doc.semester,
      sgpa: doc.sgpa,
      earnedCredits: doc.earnedCredits,
      totalCredits: doc.totalCredits,
      grades: (doc.grades as Record<string, number>) ?? {},
      updatedAt: (doc.updatedAt instanceof Date ? doc.updatedAt : new Date()).toISOString(),
    };
  }
  const db = await loadLocalDb();
  const existing = db.savedGpas.find(
    (g) => g.userId === input.userId && g.semester === input.semester && g.branch === input.branch
  );
  if (existing) {
    existing.sgpa = input.sgpa;
    existing.earnedCredits = input.earnedCredits;
    existing.totalCredits = input.totalCredits;
    existing.grades = input.grades;
    existing.updatedAt = new Date().toISOString();
    saveLocalDb(db);
    return existing;
  }
  const created: SavedSemesterGpa = {
    id: crypto.randomUUID(),
    ...input,
    updatedAt: new Date().toISOString(),
  };
  db.savedGpas.push(created);
  saveLocalDb(db);
  return created;
}

export async function deleteUserGpa(userId: string, id: string): Promise<boolean> {
  if (isMongoConnected()) {
    const res = await SemesterGpaModel.deleteOne({ _id: id, userId });
    return (res.deletedCount ?? 0) > 0;
  }
  const db = await loadLocalDb();
  const before = db.savedGpas.length;
  db.savedGpas = db.savedGpas.filter((g) => !(g.id === id && g.userId === userId));
  if (db.savedGpas.length !== before) {
    saveLocalDb(db);
    return true;
  }
  return false;
}

/* ================= DASHBOARD SUMMARY ================= */

export async function getDashboardSummary(user: User): Promise<DashboardSummary> {
  const effectiveBranch = getBranchForSemester(user.branch, user.semester);
  const semesterSubjects = ALL_MANIT_SUBJECTS.filter(
    (s) => s.branch === effectiveBranch && s.semester === user.semester
  );
  const materialsRes = await listMaterials(user.id, { page: 1, limit: 50 });
  const bookmarkIds = await getUserBookmarkIds(user.id);
  const savedGpas = await listUserGpas(user.id);
  const cgpaSummary = calculateCgpa(savedGpas);
  const chats = await listUserChats(user.id, 200);

  let recentViewIds: string[] = [];
  if (isMongoConnected()) {
    const rv = await RecentlyViewedModel.find({ userId: user.id })
      .sort({ viewedAt: -1 })
      .limit(5)
      .lean<Array<{ resourceId: string }>>();
    recentViewIds = rv.map((r) => r.resourceId);
  } else {
    const db = await loadLocalDb();
    recentViewIds = db.recentViews
      .filter((v) => v.userId === user.id)
      .sort((a, b) => b.viewedAt.localeCompare(a.viewedAt))
      .slice(0, 5)
      .map((v) => v.resourceId);
  }

  const byId = new Map(materialsRes.items.map((m) => [m.id, m]));
  const recentlyViewed = recentViewIds
    .map((id) => byId.get(id))
    .filter((m): m is StudyMaterial => Boolean(m));

  const recentMaterials = materialsRes.items
    .filter((m) => m.branch === effectiveBranch || m.semester === user.semester)
    .slice(0, 5);

  const fallbackRecent = recentMaterials.length > 0 ? recentMaterials : materialsRes.items.slice(0, 5);

  return {
    user,
    totalSubjects: ALL_MANIT_SUBJECTS.length,
    semesterSubjects,
    recentMaterials: fallbackRecent,
    recentlyViewed,
    bookmarksCount: bookmarkIds.size,
    materialsCount: materialsRes.total,
    completedMaterialsCount: recentViewIds.length,
    chatCount: chats.length,
    savedGpas,
    cgpa: Number(cgpaSummary.cgpa.toFixed(2)),
    totalEarnedCredits: savedGpas.reduce((acc, g) => acc + g.earnedCredits, 0),
    totalRegisteredCredits: cgpaSummary.totalCredits,
  };
}
