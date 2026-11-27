import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addCommentRecord,
  countTeachers,
  createMediaRecord,
  createPostRecord,
  deleteCommentRecord,
  deletePostRecord,
  getCommentById,
  getMediaRecord,
  getOrCreateUser,
  getPostById,
  getUserByUid,
  listClassMembers,
  listPostsForViewer,
  togglePostLike,
  updatePostRecord,
  updateUserProfile,
} from './src/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_CATEGORIES = new Set([
  '일상',
  '수업활동',
  '독서',
  '칭찬',
  '고민상담',
  '공지',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_AVATAR_COLORS = new Set([
  '#1D4ED8',
  '#0284C7',
  '#0369A1',
  '#2563EB',
  '#0EA5E9',
  '#1E40AF',
]);

function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  return (
    url.startsWith('/api/media/') ||
    url.startsWith('/src/assets/images/')
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '6mb' }));

  // Current authenticated user profile
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || '';
      const fallbackName =
        typeof req.user!.name === 'string' ? req.user!.name : undefined;
      const user = await getOrCreateUser(uid, email, fallbackName);
      res.json({ user });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '사용자 정보를 불러오지 못했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Update own profile (name, student number, bio, avatar color)
  app.patch('/api/users/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const existing = await getUserByUid(uid);
      if (!existing) {
        return res.status(404).json({ error: '사용자 정보를 찾을 수 없습니다.' });
      }

      const updates: Partial<{
        displayName: string;
        studentNumber: number | null;
        bio: string;
        avatarColor: string;
      }> = {};

      if (typeof req.body?.displayName === 'string') {
        const cleanName = req.body.displayName.trim().slice(0, 30);
        if (cleanName.length < 1) {
          return res.status(400).json({ error: '이름을 입력해 주세요.' });
        }
        updates.displayName = cleanName;
      }

      if (req.body?.studentNumber === null || req.body?.studentNumber === '') {
        updates.studentNumber = null;
      } else if (typeof req.body?.studentNumber === 'number') {
        const num = Math.floor(req.body.studentNumber);
        if (num < 1 || num > 99) {
          return res.status(400).json({ error: '번호는 1부터 99 사이여야 합니다.' });
        }
        updates.studentNumber = num;
      }

      if (typeof req.body?.bio === 'string') {
        updates.bio = req.body.bio.trim().slice(0, 120);
      }

      if (
        typeof req.body?.avatarColor === 'string' &&
        ALLOWED_AVATAR_COLORS.has(req.body.avatarColor)
      ) {
        updates.avatarColor = req.body.avatarColor;
      }

      const updated = await updateUserProfile(uid, updates);
      res.json({ user: updated });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '프로필 수정에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // List class members (emails visible only to teacher)
  app.get('/api/users', requireAuth, async (req: AuthRequest, res) => {
    try {
      const viewer = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || ''
      );
      const members = await listClassMembers(viewer.role === 'teacher');
      res.json({ members });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '학급 명단을 불러오지 못했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Teacher-only: manage student/teacher profile & role
  app.patch('/api/users/:uid', requireAuth, async (req: AuthRequest, res) => {
    try {
      const actor = await getUserByUid(req.user!.uid);
      if (!actor || actor.role !== 'teacher') {
        return res.status(403).json({ error: '교사만 학급 멤버를 관리할 수 있습니다.' });
      }

      const targetUid = String(req.params.uid || '').trim();
      if (!targetUid) {
        return res.status(400).json({ error: '대상 사용자가 올바르지 않습니다.' });
      }

      const target = await getUserByUid(targetUid);
      if (!target) {
        return res.status(404).json({ error: '해당 멤버를 찾을 수 없습니다.' });
      }

      const updates: Partial<{
        displayName: string;
        studentNumber: number | null;
        role: string;
      }> = {};

      if (typeof req.body?.displayName === 'string') {
        const cleanName = req.body.displayName.trim().slice(0, 30);
        if (cleanName.length >= 1) {
          updates.displayName = cleanName;
        }
      }

      if (req.body?.studentNumber === null || req.body?.studentNumber === '') {
        updates.studentNumber = null;
      } else if (typeof req.body?.studentNumber === 'number') {
        const num = Math.floor(req.body.studentNumber);
        if (num >= 1 && num <= 99) {
          updates.studentNumber = num;
        }
      }

      if (req.body?.role === 'teacher' || req.body?.role === 'student') {
        if (target.role === 'teacher' && req.body.role === 'student') {
          const teacherCount = await countTeachers();
          if (teacherCount <= 1) {
            return res
              .status(400)
              .json({ error: '최소 한 명의 교사 계정이 유지되어야 합니다.' });
          }
        }
        updates.role = req.body.role;
      }

      const updated = await updateUserProfile(targetUid, updates);
      res.json({ user: updated });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '멤버 정보 수정에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Upload photo into PostgreSQL media table
  app.post('/api/media', requireAuth, async (req: AuthRequest, res) => {
    try {
      const mimeType = req.body?.mimeType;
      const dataBase64 = req.body?.dataBase64;

      if (
        typeof mimeType !== 'string' ||
        !ALLOWED_IMAGE_MIME_TYPES.has(mimeType)
      ) {
        return res
          .status(400)
          .json({ error: 'JPG, PNG, WebP, GIF 이미지 파일만 업로드할 수 있습니다.' });
      }

      if (typeof dataBase64 !== 'string' || dataBase64.length < 16) {
        return res.status(400).json({ error: '올바른 이미지 데이터가 아닙니다.' });
      }

      if (dataBase64.length > 4_000_000) {
        return res
          .status(400)
          .json({ error: '이미지 용량이 너무 큽니다. 더 작은 사진을 선택해 주세요.' });
      }

      const created = await createMediaRecord(
        req.user!.uid,
        mimeType,
        dataBase64
      );
      res.status(201).json({ url: `/api/media/${created.id}` });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '사진 업로드에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Serve uploaded media safely
  app.get('/api/media/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).send('Invalid media id');
      }

      const record = await getMediaRecord(id);
      if (!record || !ALLOWED_IMAGE_MIME_TYPES.has(record.mimeType)) {
        return res.status(404).send('Not found');
      }

      const buffer = Buffer.from(record.dataBase64, 'base64');
      res.setHeader('Content-Type', record.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(buffer);
    } catch {
      res.status(500).send('Failed to load image');
    }
  });

  // List posts (strictly filtered on server for secret posts & hidden status)
  app.get('/api/posts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const viewer = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || ''
      );

      const rawScope = typeof req.query.scope === 'string' ? req.query.scope : 'feed';
      const scope =
        rawScope === 'secret' ||
        rawScope === 'all' ||
        rawScope === 'hidden' ||
        rawScope === 'feed'
          ? rawScope
          : 'feed';

      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const authorUid =
        typeof req.query.authorUid === 'string' && req.query.authorUid.trim()
          ? req.query.authorUid.trim()
          : undefined;

      const items = await listPostsForViewer({
        viewerUid: viewer.uid,
        viewerRole: viewer.role,
        scope,
        category,
        authorUid,
      });

      res.json({ posts: items });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '피드를 불러오지 못했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Create a post (public or secret to teacher)
  app.post('/api/posts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const author = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || ''
      );

      const rawCaption =
        typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
      const rawImageUrl = req.body?.imageUrl ?? null;

      if (rawImageUrl !== null && !isSafeImageUrl(rawImageUrl)) {
        return res.status(400).json({ error: '유효하지 않은 이미지 경로입니다.' });
      }

      if (!rawCaption && !rawImageUrl) {
        return res.status(400).json({ error: '사진이나 글 내용을 입력해 주세요.' });
      }

      if (rawCaption.length > 2000) {
        return res.status(400).json({ error: '내용은 2,000자 이하로 작성해 주세요.' });
      }

      let category =
        typeof req.body?.category === 'string' &&
        ALLOWED_CATEGORIES.has(req.body.category)
          ? req.body.category
          : '일상';

      if (category === '공지' && author.role !== 'teacher') {
        category = '일상';
      }

      const isSecret = Boolean(req.body?.isSecret);
      const isPinned =
        author.role === 'teacher' && !isSecret && Boolean(req.body?.isPinned);

      const created = await createPostRecord({
        authorUid: author.uid,
        caption: rawCaption,
        category,
        imageUrl: rawImageUrl,
        isSecret,
        isPinned,
      });

      res.status(201).json({ post: created });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '게시물 등록에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Update post (author edits content; teacher moderates pin/hide/note/review)
  app.patch('/api/posts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId) || postId <= 0) {
        return res.status(400).json({ error: '잘못된 게시물 번호입니다.' });
      }

      const actor = await getUserByUid(req.user!.uid);
      if (!actor) {
        return res.status(403).json({ error: '권한이 없습니다.' });
      }

      const existing = await getPostById(postId);
      if (!existing) {
        return res.status(404).json({ error: '게시물을 찾을 수 없습니다.' });
      }

      const isTeacher = actor.role === 'teacher';
      const isAuthor = existing.authorUid === actor.uid;

      if (!isTeacher && !isAuthor) {
        return res.status(403).json({ error: '이 게시물을 수정할 권한이 없습니다.' });
      }

      const updates: Parameters<typeof updatePostRecord>[1] = {};

      if (typeof req.body?.caption === 'string') {
        const cleanCaption = req.body.caption.trim();
        if (!cleanCaption && !existing.imageUrl) {
          return res.status(400).json({ error: '내용을 입력해 주세요.' });
        }
        if (cleanCaption.length > 2000) {
          return res.status(400).json({ error: '내용은 2,000자 이하로 작성해 주세요.' });
        }
        updates.caption = cleanCaption;
      }

      if (
        typeof req.body?.category === 'string' &&
        ALLOWED_CATEGORIES.has(req.body.category)
      ) {
        if (req.body.category === '공지' && !isTeacher) {
          return res.status(403).json({ error: '공지 카테고리는 교사만 사용할 수 있습니다.' });
        }
        updates.category = req.body.category;
      }

      if (typeof req.body?.isSecret === 'boolean' && (isAuthor || isTeacher)) {
        updates.isSecret = req.body.isSecret;
        if (req.body.isSecret) {
          updates.isPinned = false;
        }
      }

      // Teacher-only moderation controls
      if (isTeacher) {
        if (typeof req.body?.isPinned === 'boolean') {
          updates.isPinned = req.body.isPinned;
        }
        if (req.body?.status === 'published' || req.body?.status === 'hidden') {
          updates.status = req.body.status;
        }
        if (req.body?.teacherNote === null) {
          updates.teacherNote = null;
        } else if (typeof req.body?.teacherNote === 'string') {
          updates.teacherNote = req.body.teacherNote.trim().slice(0, 1000);
          updates.reviewedByTeacher = true;
        }
        if (typeof req.body?.reviewedByTeacher === 'boolean') {
          updates.reviewedByTeacher = req.body.reviewedByTeacher;
        }
      }

      const updated = await updatePostRecord(postId, updates);
      res.json({ post: updated });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '게시물 수정에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Delete post (author or teacher)
  app.delete('/api/posts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId) || postId <= 0) {
        return res.status(400).json({ error: '잘못된 게시물 번호입니다.' });
      }

      const actor = await getUserByUid(req.user!.uid);
      const existing = await getPostById(postId);
      if (!existing) {
        return res.status(404).json({ error: '게시물을 찾을 수 없습니다.' });
      }

      if (!actor || (actor.role !== 'teacher' && existing.authorUid !== actor.uid)) {
        return res.status(403).json({ error: '게시물을 삭제할 권한이 없습니다.' });
      }

      await deletePostRecord(postId);
      res.json({ deletedId: postId });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '게시물 삭제에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Add comment to a post (enforcing secret post visibility)
  app.post(
    '/api/posts/:id/comments',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const postId = Number(req.params.id);
        if (!Number.isInteger(postId) || postId <= 0) {
          return res.status(400).json({ error: '잘못된 게시물 번호입니다.' });
        }

        const actor = await getOrCreateUser(
          req.user!.uid,
          req.user!.email || ''
        );
        const post = await getPostById(postId);
        if (!post) {
          return res.status(404).json({ error: '게시물을 찾을 수 없습니다.' });
        }

        const isTeacher = actor.role === 'teacher';
        const isAuthor = post.authorUid === actor.uid;

        if ((post.isSecret && !isTeacher && !isAuthor) || (post.status === 'hidden' && !isTeacher)) {
          return res.status(403).json({ error: '이 게시물에 댓글을 작성할 수 없습니다.' });
        }

        const content =
          typeof req.body?.content === 'string' ? req.body.content.trim() : '';
        if (!content || content.length > 500) {
          return res.status(400).json({ error: '댓글은 1~500자 사이로 입력해 주세요.' });
        }

        const created = await addCommentRecord(postId, actor.uid, content);
        res.status(201).json({
          comment: {
            ...created,
            authorName: actor.displayName,
            authorNumber: actor.studentNumber,
            authorRole: actor.role,
            authorAvatarColor: actor.avatarColor,
          },
        });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : '댓글 등록에 실패했습니다.';
        res.status(500).json({ error: message });
      }
    }
  );

  // Delete comment (comment author or teacher)
  app.delete(
    '/api/comments/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const commentId = Number(req.params.id);
        if (!Number.isInteger(commentId) || commentId <= 0) {
          return res.status(400).json({ error: '잘못된 댓글 번호입니다.' });
        }

        const actor = await getUserByUid(req.user!.uid);
        const existing = await getCommentById(commentId);
        if (!existing) {
          return res.status(404).json({ error: '댓글을 찾을 수 없습니다.' });
        }

        if (
          !actor ||
          (actor.role !== 'teacher' && existing.authorUid !== actor.uid)
        ) {
          return res.status(403).json({ error: '댓글을 삭제할 권한이 없습니다.' });
        }

        await deleteCommentRecord(commentId);
        res.json({ deletedId: commentId });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : '댓글 삭제에 실패했습니다.';
        res.status(500).json({ error: message });
      }
    }
  );

  // Toggle like on a post
  app.post('/api/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId) || postId <= 0) {
        return res.status(400).json({ error: '잘못된 게시물 번호입니다.' });
      }

      const actor = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || ''
      );
      const post = await getPostById(postId);
      if (!post) {
        return res.status(404).json({ error: '게시물을 찾을 수 없습니다.' });
      }

      const isTeacher = actor.role === 'teacher';
      const isAuthor = post.authorUid === actor.uid;
      if ((post.isSecret && !isTeacher && !isAuthor) || (post.status === 'hidden' && !isTeacher)) {
        return res.status(403).json({ error: '이 게시물에 접근할 수 없습니다.' });
      }

      const result = await togglePostLike(postId, actor.uid);
      res.json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : '좋아요 처리에 실패했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware in dev, static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
