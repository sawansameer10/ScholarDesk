import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Router, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import type { AssistantMode, BranchKey, ResourceType } from '../../src/types/portal';
import { getBranchForSemester } from '../../src/utils/sgpa';
import { buildPdfFilename, generateMaterialPdfBuffer } from '../services/pdf';
import {
  clearUserChats,
  createMaterial,
  createUser,
  deleteMaterial,
  deleteUserGpa,
  findUserByEmail,
  getDashboardSummary,
  getMaterialById,
  getSubjectById,
  incrementDownload,
  listMaterials,
  listSubjects,
  listUserChats,
  listUserGpas,
  recordMaterialView,
  saveChatEntry,
  toggleBookmark,
  updateUserProfile,
  upsertUserGpa,
} from '../data/store';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signToken,
  type AuthRequest,
} from '../middleware/auth';
import { askGeminiAcademic } from '../services/gemini';

const router = Router();

const UPLOADS_DIR = path.resolve(process.cwd(), 'server', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const uploadDisk = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const safeExt = ext && ext.length <= 8 ? ext : '.bin';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload PDF, TXT, MD, PNG, JPG, or WEBP files.'));
    }
  },
});

const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported attachment format. Please upload PDF, PNG, JPG, WEBP, TXT, or MD files.'));
    }
  },
});

const branchEnum = z.enum(['FIRSTYEAR', 'CSE', 'ECE', 'MDS']);
const resourceTypeEnum = z.enum([
  'Notes',
  'PDF',
  'Important Questions',
  'PYQ',
  'Syllabus',
  'Reference Book',
  'Video Lecture',
]);
const assistantModeEnum = z.enum([
  'general',
  'summarize',
  'explain',
  'solve_pyq',
  'important_questions',
]);

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Enter a valid email address.').max(120),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  branch: branchEnum.default('CSE'),
  semester: z.coerce.number().int().min(1).max(8).default(4),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  branch: branchEnum.optional(),
  semester: z.coerce.number().int().min(1).max(8).optional(),
  targetSgpa: z.coerce.number().min(0).max(10).optional(),
});

const gpaSchema = z.object({
  branch: branchEnum,
  semester: z.coerce.number().int().min(1).max(8),
  sgpa: z.coerce.number().min(0).max(10),
  earnedCredits: z.coerce.number().min(0).max(60),
  totalCredits: z.coerce.number().min(1).max(60),
  grades: z.record(z.string(), z.coerce.number().min(0).max(10)).default({}),
});

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function resolveUploadPath(storedFileName: string): string | null {
  if (!storedFileName || storedFileName.includes('/') || storedFileName.includes('\\')) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, storedFileName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function handleError(res: Response, err: unknown) {
  const status = (err as { statusCode?: number })?.statusCode ?? 500;
  const message = err instanceof Error ? err.message : 'Internal server error.';
  res.status(status).json({ error: message });
}

/* ================= AUTH ROUTES ================= */

router.post('/auth/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid registration data.' });
      return;
    }

    const existing = await findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await createUser({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      branch: parsed.data.branch,
      semester: parsed.data.semester,
    });

    const token = signToken(user.id);
    setAuthCookie(res, token);
    res.status(201).json({ token, user });
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials.' });
      return;
    }

    const stored = await findUserByEmail(parsed.data.email);
    if (!stored) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const match = await bcrypt.compare(parsed.data.password, stored.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = {
      id: stored.id,
      name: stored.name,
      email: stored.email,
      semester: stored.semester,
      branch: stored.branch,
      targetSgpa: stored.targetSgpa,
      avatarUrl: stored.avatarUrl,
      createdAt: stored.createdAt,
    };

    const token = signToken(user.id);
    setAuthCookie(res, token);
    res.json({ token, user });
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

router.get('/auth/session', async (req: AuthRequest, res) => {
  try {
    const authHeader = req.headers.authorization;
    const cookieToken = req.cookies?.scholardesk_token;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : typeof cookieToken === 'string'
        ? cookieToken
        : '';
    if (!token) {
      res.json({ user: null });
      return;
    }
    // Delegate verification using requireAuth logic safely
    await new Promise<void>((resolve) => {
      requireAuth(req, {
        status: () => ({ json: () => { res.json({ user: null }); resolve(); } }),
      } as unknown as Response, () => {
        res.json({ user: req.user ?? null });
        resolve();
      });
    });
  } catch {
    res.json({ user: null });
  }
});

/* ================= PROFILE & DASHBOARD ================= */

router.patch('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' });
      return;
    }
    const nextSem = parsed.data.semester ?? req.user!.semester;
    const rawBranch = parsed.data.branch ?? req.user!.branch;
    const nextBranch = getBranchForSemester(rawBranch, nextSem);

    const updated = await updateUserProfile(req.user!.id, {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      semester: nextSem,
      branch: nextBranch,
      ...(parsed.data.targetSgpa !== undefined ? { targetSgpa: parsed.data.targetSgpa } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  } catch (err) {
    handleError(res, err);
  }
});

router.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const summary = await getDashboardSummary(req.user!);
    res.json(summary);
  } catch (err) {
    handleError(res, err);
  }
});

/* ================= SUBJECTS ================= */

router.get('/subjects', requireAuth, async (req: AuthRequest, res) => {
  try {
    const branchParam = typeof req.query.branch === 'string' ? req.query.branch : undefined;
    const semesterParam = typeof req.query.semester === 'string' ? Number(req.query.semester) : undefined;
    const searchParam = typeof req.query.search === 'string' ? req.query.search : undefined;

    const branch = branchParam && branchEnum.safeParse(branchParam).success ? (branchParam as BranchKey) : undefined;
    const semester =
      semesterParam && Number.isInteger(semesterParam) && semesterParam >= 1 && semesterParam <= 8
        ? semesterParam
        : undefined;

    const subjects = await listSubjects({ branch, semester, search: searchParam });
    res.json({ items: subjects, total: subjects.length });
  } catch (err) {
    handleError(res, err);
  }
});

router.get('/subjects/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const subject = await getSubjectById(String(req.params.id));
    if (!subject) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }
    const materials = await listMaterials(req.user!.id, {
      subjectId: subject.id,
      page: 1,
      limit: 50,
    });
    res.json({ subject, materials: materials.items });
  } catch (err) {
    handleError(res, err);
  }
});

/* ================= STUDY MATERIALS ================= */

router.get('/materials', requireAuth, async (req: AuthRequest, res) => {
  try {
    const branchParam = typeof req.query.branch === 'string' ? req.query.branch : undefined;
    const semParam = typeof req.query.semester === 'string' ? Number(req.query.semester) : undefined;
    const unitParam = typeof req.query.unit === 'string' ? Number(req.query.unit) : undefined;
    const typeParam = typeof req.query.resourceType === 'string' ? req.query.resourceType : undefined;
    const subjectId = typeof req.query.subjectId === 'string' && req.query.subjectId ? req.query.subjectId : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const bookmarkedOnly = req.query.bookmarkedOnly === 'true';
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 12;

    const branch = branchParam && branchEnum.safeParse(branchParam).success ? (branchParam as BranchKey) : undefined;
    const resourceType =
      typeParam && resourceTypeEnum.safeParse(typeParam).success ? (typeParam as ResourceType) : undefined;

    const result = await listMaterials(req.user!.id, {
      branch,
      semester: semParam && Number.isInteger(semParam) && semParam >= 1 && semParam <= 8 ? semParam : undefined,
      subjectId,
      unit: unitParam && Number.isInteger(unitParam) && unitParam > 0 ? unitParam : undefined,
      resourceType,
      search,
      bookmarkedOnly,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 12,
    });

    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/materials', requireAuth, uploadDisk.single('file'), async (req: AuthRequest, res) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const subjectId = typeof req.body.subjectId === 'string' ? req.body.subjectId.trim() : '';
    const unitRaw = Number(req.body.unit ?? 1);
    const unit = Number.isInteger(unitRaw) && unitRaw >= 0 && unitRaw <= 10 ? unitRaw : 1;
    const typeParsed = resourceTypeEnum.safeParse(req.body.resourceType);
    const externalUrlRaw = typeof req.body.externalUrl === 'string' ? req.body.externalUrl.trim() : '';
    const notesContent = typeof req.body.contentText === 'string' ? req.body.contentText.trim() : '';

    if (title.length < 3 || title.length > 180) {
      res.status(400).json({ error: 'Title must be between 3 and 180 characters.' });
      return;
    }
    if (!typeParsed.success) {
      res.status(400).json({ error: 'Select a valid resource type.' });
      return;
    }
    const subject = await getSubjectById(subjectId);
    if (!subject) {
      res.status(400).json({ error: 'Please select a valid subject.' });
      return;
    }
    if (externalUrlRaw && !isSafeHttpUrl(externalUrlRaw)) {
      res.status(400).json({ error: 'External URL must start with http:// or https://.' });
      return;
    }

    const file = req.file;
    if (file && (file.mimetype === 'text/plain' || file.mimetype === 'text/markdown')) {
      // Allow previewing uploaded text files cleanly
    }

    const material = await createMaterial({
      title,
      description: description || `${typeParsed.data} resource for ${subject.name} (Unit ${unit === 0 ? 'All' : unit}).`,
      subject,
      unit,
      resourceType: typeParsed.data,
      externalUrl: externalUrlRaw || undefined,
      fileName: file?.originalname,
      storedFileName: file?.filename,
      fileSize: file?.size,
      mimeType: file?.mimetype,
      contentText: notesContent || undefined,
      uploadedById: req.user!.id,
      uploadedByName: req.user!.name,
    });

    res.status(201).json({ material });
  } catch (err) {
    handleError(res, err);
  }
});

router.get('/materials/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const mat = await getMaterialById(id, req.user!.id);
    if (!mat) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }
    await recordMaterialView(req.user!.id, id);
    const { storedFileName: _sf, ...safe } = mat;
    res.json({ material: safe });
  } catch (err) {
    handleError(res, err);
  }
});

router.get('/materials/:id/download', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const mat = await getMaterialById(id, req.user!.id);
    if (!mat) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }

    await incrementDownload(id);
    await recordMaterialView(req.user!.id, id);

    // 1. Real uploaded file on disk (serve PDF directly, or convert TXT/MD uploads to PDF)
    if (mat.storedFileName) {
      const safePath = resolveUploadPath(mat.storedFileName);
      if (safePath && fs.existsSync(safePath)) {
        const lowerName = (mat.fileName || mat.storedFileName).toLowerCase();
        if (lowerName.endsWith('.pdf')) {
          const pdfName = buildPdfFilename(
            (mat.fileName || mat.title).replace(/\.pdf$/i, ''),
            mat.subjectCode,
            mat.resourceType
          );
          res.download(safePath, pdfName);
          return;
        }
        if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
          const textBody = fs.readFileSync(safePath, 'utf8');
          const pdfBuffer = await generateMaterialPdfBuffer({
            title: mat.title,
            description: mat.description,
            subjectName: mat.subjectName,
            subjectCode: mat.subjectCode,
            branch: mat.branch,
            semester: mat.semester,
            unit: mat.unit,
            resourceType: mat.resourceType,
            uploadedByName: mat.uploadedByName,
            contentText: textBody,
          });
          const pdfName = buildPdfFilename(mat.title, mat.subjectCode, mat.resourceType);
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${pdfName}"`);
          res.setHeader('Content-Length', String(pdfBuffer.length));
          res.send(pdfBuffer);
          return;
        }
        res.download(safePath, mat.fileName || `${mat.subjectCode}.pdf`);
        return;
      }
    }

    // 2. Local bundled PDF asset (e.g., official 2024 Scheme PDF)
    if (mat.externalUrl && mat.externalUrl.startsWith('/assets/')) {
      const assetsRoot = path.resolve(process.cwd(), 'public', 'assets');
      const relativeAsset = mat.externalUrl.replace(/^\/assets\/+/, '');
      const resolvedAsset = path.resolve(assetsRoot, relativeAsset);
      if (resolvedAsset.startsWith(assetsRoot + path.sep) && fs.existsSync(resolvedAsset)) {
        const pdfName = buildPdfFilename(mat.title, mat.subjectCode, mat.resourceType);
        res.setHeader('Content-Type', 'application/pdf');
        res.download(resolvedAsset, pdfName);
        return;
      }
    }

    // 3. Generate a clean downloadable PDF from structured notes / PYQs / syllabi
    if (mat.contentText) {
      const pdfBuffer = await generateMaterialPdfBuffer({
        title: mat.title,
        description: mat.description,
        subjectName: mat.subjectName,
        subjectCode: mat.subjectCode,
        branch: mat.branch,
        semester: mat.semester,
        unit: mat.unit,
        resourceType: mat.resourceType,
        uploadedByName: mat.uploadedByName,
        contentText: mat.contentText,
      });
      const pdfName = buildPdfFilename(mat.title, mat.subjectCode, mat.resourceType);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${pdfName}"`);
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.send(pdfBuffer);
      return;
    }

    if (mat.externalUrl && isSafeHttpUrl(mat.externalUrl)) {
      res.redirect(mat.externalUrl);
      return;
    }

    res.status(404).json({ error: 'No downloadable file attached to this resource.' });
  } catch (err) {
    handleError(res, err);
  }
});

router.delete('/materials/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const result = await deleteMaterial(id, req.user!.id);
    if (!result.ok) {
      res.status(result.status).json({ error: result.message });
      return;
    }
    if (result.storedFileName) {
      const safePath = resolveUploadPath(result.storedFileName);
      if (safePath && fs.existsSync(safePath)) {
        fs.unlinkSync(safePath);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

/* ================= BOOKMARKS ================= */

router.post('/bookmarks/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const resourceId = typeof req.body.resourceId === 'string' ? req.body.resourceId.trim() : '';
    if (!resourceId) {
      res.status(400).json({ error: 'Resource ID is required.' });
      return;
    }
    const isBookmarked = await toggleBookmark(req.user!.id, resourceId);
    res.json({ resourceId, isBookmarked });
  } catch (err) {
    handleError(res, err);
  }
});

/* ================= GLOBAL SEARCH ================= */

router.get('/search', requireAuth, async (req: AuthRequest, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      res.json({ subjects: [], materials: [] });
      return;
    }
    const [subjects, materialsRes] = await Promise.all([
      listSubjects({ search: q }),
      listMaterials(req.user!.id, { search: q, page: 1, limit: 15 }),
    ]);
    res.json({
      subjects: subjects.slice(0, 10),
      materials: materialsRes.items,
    });
  } catch (err) {
    handleError(res, err);
  }
});

/* ================= SGPA / CGPA TRACKER ================= */

router.get('/gpa', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await listUserGpas(req.user!.id);
    res.json({ items });
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/gpa', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = gpaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid SGPA entry.' });
      return;
    }
    const saved = await upsertUserGpa({
      userId: req.user!.id,
      ...parsed.data,
    });
    res.json({ item: saved });
  } catch (err) {
    handleError(res, err);
  }
});

router.delete('/gpa/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ok = await deleteUserGpa(req.user!.id, String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Saved semester entry not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

/* ================= AI ASSISTANT (GEMINI) ================= */

router.get('/ai/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await listUserChats(req.user!.id, 80);
    res.json({ items });
  } catch (err) {
    handleError(res, err);
  }
});

router.delete('/ai/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    await clearUserChats(req.user!.id);
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

router.post('/ai/ask', requireAuth, uploadMemory.single('attachment'), async (req: AuthRequest, res) => {
  try {
    const questionRaw = typeof req.body.question === 'string' ? req.body.question.trim() : '';
    const modeParsed = assistantModeEnum.safeParse(req.body.mode ?? 'general');
    const mode: AssistantMode = modeParsed.success ? modeParsed.data : 'general';
    const subjectContext =
      typeof req.body.subjectContext === 'string' && req.body.subjectContext.trim()
        ? req.body.subjectContext.trim().slice(0, 120)
        : undefined;
    const sessionId =
      typeof req.body.sessionId === 'string' && req.body.sessionId.trim()
        ? req.body.sessionId.trim().slice(0, 80)
        : 'default-session';

    const file = req.file;
    if (!questionRaw && !file) {
      res.status(400).json({ error: 'Please type a question or attach a study document.' });
      return;
    }
    if (questionRaw.length > 4000) {
      res.status(400).json({ error: 'Question is too long (maximum 4000 characters).' });
      return;
    }

    const effectiveQuestion =
      questionRaw ||
      (mode === 'summarize'
        ? `Summarize the attached study document (${file?.originalname ?? 'file'}).`
        : mode === 'important_questions'
        ? `Generate important exam questions from the attached document (${file?.originalname ?? 'file'}).`
        : `Explain the key concepts in the attached document (${file?.originalname ?? 'file'}).`);

    const history = await listUserChats(req.user!.id, 8);

    const { responseText, isAcademic } = await askGeminiAcademic({
      question: effectiveQuestion,
      mode,
      subjectContext,
      history,
      attachment: file
        ? {
            buffer: file.buffer,
            mimeType: file.mimetype,
            originalName: file.originalname,
          }
        : undefined,
    });

    const entry = await saveChatEntry({
      userId: req.user!.id,
      sessionId,
      question: effectiveQuestion,
      response: responseText,
      mode,
      subjectContext,
      attachment: file
        ? {
            name: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
          }
        : undefined,
      isAcademic,
    });

    res.status(201).json({ message: entry });
  } catch (err) {
    handleError(res, err);
  }
});

// Multer & validation error handler
router.use((err: unknown, _req: unknown, res: Response, _next: unknown) => {
  handleError(res, err);
});

export default router;
