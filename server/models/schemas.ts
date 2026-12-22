import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    semester: { type: Number, required: true, min: 1, max: 8, default: 4, index: true },
    branch: {
      type: String,
      required: true,
      enum: ['FIRSTYEAR', 'CSE', 'ECE', 'MDS'],
      default: 'CSE',
      index: true,
    },
    targetSgpa: { type: Number, default: 8.5, min: 0, max: 10 },
    avatarUrl: { type: String },
  },
  { timestamps: true }
);

const SyllabusUnitSchema = new Schema(
  {
    unit: { type: Number, required: true },
    title: { type: String, required: true },
    topics: [{ type: String }],
  },
  { _id: false }
);

const SubjectSchema = new Schema(
  {
    slugId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, index: true },
    branch: {
      type: String,
      required: true,
      enum: ['FIRSTYEAR', 'CSE', 'ECE', 'MDS'],
      index: true,
    },
    semester: { type: Number, required: true, min: 1, max: 8, index: true },
    credit: { type: Number, required: true, min: 1, max: 12 },
    ltp: { type: String },
    note: { type: String },
    category: {
      type: String,
      enum: ['Theory', 'Lab', 'Project', 'Elective', 'Training'],
      default: 'Theory',
    },
    description: { type: String, default: '' },
    syllabus: [SyllabusUnitSchema],
  },
  { timestamps: true }
);
SubjectSchema.index({ branch: 1, semester: 1 });
SubjectSchema.index({ name: 'text', code: 'text' });

const StudyMaterialSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', maxlength: 1000 },
    subjectId: { type: String, required: true, index: true },
    subjectName: { type: String, required: true },
    subjectCode: { type: String, required: true },
    branch: {
      type: String,
      required: true,
      enum: ['FIRSTYEAR', 'CSE', 'ECE', 'MDS'],
      index: true,
    },
    semester: { type: Number, required: true, min: 1, max: 8, index: true },
    unit: { type: Number, required: true, min: 0, max: 10, default: 1 },
    resourceType: {
      type: String,
      required: true,
      enum: [
        'Notes',
        'PDF',
        'Important Questions',
        'PYQ',
        'Syllabus',
        'Reference Book',
        'Video Lecture',
      ],
      index: true,
    },
    fileUrl: { type: String, default: '' },
    fileName: { type: String },
    storedFileName: { type: String },
    fileSize: { type: Number },
    mimeType: { type: String },
    externalUrl: { type: String },
    contentText: { type: String },
    uploadedById: { type: Schema.Types.ObjectId, ref: 'User' },
    uploadedByName: { type: String, default: 'Faculty Archive' },
    downloads: { type: Number, default: 0 },
  },
  { timestamps: true }
);
StudyMaterialSchema.index({ branch: 1, semester: 1, resourceType: 1 });
StudyMaterialSchema.index({ title: 'text', description: 'text', subjectName: 'text' });

const ChatHistorySchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    sessionId: { type: String, required: true, index: true },
    question: { type: String, required: true },
    response: { type: String, required: true },
    mode: {
      type: String,
      enum: ['general', 'summarize', 'explain', 'solve_pyq', 'important_questions'],
      default: 'general',
    },
    subjectContext: { type: String },
    attachment: {
      name: { type: String },
      mimeType: { type: String },
      size: { type: Number },
    },
    isAcademic: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: 'timestamp', updatedAt: false } }
);
ChatHistorySchema.index({ userId: 1, timestamp: -1 });

const BookmarkSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    resourceId: { type: String, required: true, index: true },
  },
  { timestamps: true }
);
BookmarkSchema.index({ userId: 1, resourceId: 1 }, { unique: true });

const RecentlyViewedSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    resourceId: { type: String, required: true },
    viewedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);
RecentlyViewedSchema.index({ userId: 1, resourceId: 1 }, { unique: true });

const SemesterGpaSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    branch: {
      type: String,
      required: true,
      enum: ['FIRSTYEAR', 'CSE', 'ECE', 'MDS'],
    },
    semester: { type: Number, required: true, min: 1, max: 8 },
    sgpa: { type: Number, required: true, min: 0, max: 10 },
    earnedCredits: { type: Number, required: true },
    totalCredits: { type: Number, required: true },
    grades: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
SemesterGpaSchema.index({ userId: 1, branch: 1, semester: 1 }, { unique: true });

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const SubjectModel = mongoose.models.Subject || mongoose.model('Subject', SubjectSchema);
export const StudyMaterialModel =
  mongoose.models.StudyMaterial || mongoose.model('StudyMaterial', StudyMaterialSchema);
export const ChatHistoryModel =
  mongoose.models.ChatHistory || mongoose.model('ChatHistory', ChatHistorySchema);
export const BookmarkModel =
  mongoose.models.Bookmark || mongoose.model('Bookmark', BookmarkSchema);
export const RecentlyViewedModel =
  mongoose.models.RecentlyViewed || mongoose.model('RecentlyViewed', RecentlyViewedSchema);
export const SemesterGpaModel =
  mongoose.models.SemesterGpa || mongoose.model('SemesterGpa', SemesterGpaSchema);
