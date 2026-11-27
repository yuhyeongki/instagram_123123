import { and, count, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { comments, likes, media, posts, users } from './schema.ts';

const AVATAR_PALETTE = [
  '#1D4ED8',
  '#0284C7',
  '#0369A1',
  '#2563EB',
  '#0EA5E9',
  '#1E40AF',
];

function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

function isInitialTeacherEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (normalized === 'megayhk@gmail.com') {
    return true;
  }
  const extra = (process.env.TEACHER_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return extra.includes(normalized);
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  fallbackName?: string
) {
  try {
    const cleanEmail = email.trim();
    const initialRole = isInitialTeacherEmail(cleanEmail) ? 'teacher' : 'student';
    const defaultName =
      fallbackName?.trim() ||
      (initialRole === 'teacher'
        ? '담임선생님'
        : cleanEmail.split('@')[0] || '학생');

    const [user] = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        displayName: defaultName,
        role: initialRole,
        avatarColor: pickAvatarColor(uid),
        bio:
          initialRole === 'teacher'
            ? '우리 반 이야기를 함께 나누는 담임교사입니다.'
            : '파란반 학생입니다.',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
        },
      })
      .returning();

    return user;
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('사용자 정보를 불러오지 못했습니다.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const [user] = await db.select().from(users).where(eq(users.uid, uid));
    return user || null;
  } catch (error) {
    console.error('Database query failed in getUserByUid:', error);
    throw new Error('사용자 조회에 실패했습니다.', { cause: error });
  }
}

let seedChecked = false;

export async function ensureInitialSeedData() {
  if (seedChecked) return;
  try {
    const [{ total }] = await db.select({ total: count() }).from(posts);
    if (Number(total) > 0) {
      seedChecked = true;
      return;
    }

    await db
      .insert(users)
      .values([
        {
          uid: 'seed-teacher-1',
          email: 'teacher.class@example.edu',
          displayName: '김하늘 선생님',
          studentNumber: null,
          role: 'teacher',
          avatarColor: '#1D4ED8',
          bio: '3학년 파란반 담임선생님입니다. 따뜻한 하루를 기록해요.',
        },
        {
          uid: 'seed-student-1',
          email: 'student3@example.edu',
          displayName: '이서준',
          studentNumber: 3,
          role: 'student',
          avatarColor: '#0284C7',
          bio: '과학 실험과 책 읽기를 좋아합니다.',
        },
        {
          uid: 'seed-student-2',
          email: 'student11@example.edu',
          displayName: '박지우',
          studentNumber: 11,
          role: 'student',
          avatarColor: '#0369A1',
          bio: '수채화 그리기가 취미예요.',
        },
      ])
      .onConflictDoNothing();

    const insertedPosts = await db
      .insert(posts)
      .values([
        {
          authorUid: 'seed-teacher-1',
          caption:
            '파란반 클래스그램에 오신 것을 환영해요! 오늘 수업에서 찍은 사진이나 칭찬하고 싶은 친구 이야기를 자유롭게 올려주세요. 선생님께만 전하고 싶은 이야기는 작성 시 "선생님께만 비밀글"을 선택하면 안전하게 전달됩니다.',
          category: '공지',
          imageUrl: '/src/assets/images/class_banner_blue_1795761869373.jpg',
          isSecret: false,
          isPinned: true,
          status: 'published',
          reviewedByTeacher: true,
        },
        {
          authorUid: 'seed-student-1',
          caption:
            '오늘 과학 시간에 파란색 용액 확산 실험을 했어요! 비커 속 색소가 천천히 퍼지는 모습을 돋보기로 관찰하니 정말 신기했어요.',
          category: '수업활동',
          imageUrl: '/src/assets/images/post_science_experiment_1795761870519.jpg',
          isSecret: false,
          isPinned: false,
          status: 'published',
          reviewedByTeacher: true,
        },
        {
          authorUid: 'seed-student-2',
          caption:
            '미술 시간 우리 반 바다 수채화 전시회! 다들 파란 물감 농도 조절을 너무 잘해서 교실이 바다처럼 시원해 보여요.',
          category: '수업활동',
          imageUrl: '/src/assets/images/post_art_watercolor_1795761871033.jpg',
          isSecret: false,
          isPinned: false,
          status: 'published',
          reviewedByTeacher: true,
        },
        {
          authorUid: 'seed-student-1',
          caption:
            '점심시간마다 책 읽는 우리 반 독서 코너. 파란 쿠션에 앉아서 이야기책 읽을 때가 하루 중 제일 편안해요.',
          category: '독서',
          imageUrl: '/src/assets/images/post_reading_corner_1795761871274.jpg',
          isSecret: false,
          isPinned: false,
          status: 'published',
          reviewedByTeacher: true,
        },
        {
          authorUid: 'seed-student-2',
          caption:
            '선생님, 모둠 활동할 때 친구들 앞에서 발표하는 게 아직 조금 떨려요. 다음 주 발표 순서 전에 잠깐 연습 도와주실 수 있을까요?',
          category: '고민상담',
          imageUrl: null,
          isSecret: true,
          isPinned: false,
          status: 'published',
          teacherNote: null,
          reviewedByTeacher: false,
        },
      ])
      .returning();

    if (insertedPosts.length >= 2) {
      await db.insert(comments).values([
        {
          postId: insertedPosts[1].id,
          authorUid: 'seed-teacher-1',
          content: '관찰 기록 노트도 아주 꼼꼼하게 잘 정리했네요! 멋져요 서준이.',
        },
        {
          postId: insertedPosts[1].id,
          authorUid: 'seed-student-2',
          content: '우리 모둠 비커도 색깔 진짜 예쁘게 나왔어!',
        },
      ]);
      await db
        .insert(likes)
        .values([
          { postId: insertedPosts[0].id, userUid: 'seed-student-1' },
          { postId: insertedPosts[0].id, userUid: 'seed-student-2' },
          { postId: insertedPosts[1].id, userUid: 'seed-teacher-1' },
          { postId: insertedPosts[2].id, userUid: 'seed-student-1' },
        ])
        .onConflictDoNothing();
    }

    seedChecked = true;
  } catch (error) {
    console.error('Database query failed in ensureInitialSeedData:', error);
    throw new Error('초기 학급 데이터를 준비하지 못했습니다.', { cause: error });
  }
}

export interface PostFeedOptions {
  viewerUid: string;
  viewerRole: string;
  scope?: 'feed' | 'secret' | 'all' | 'hidden';
  category?: string;
  authorUid?: string;
}

export async function listPostsForViewer(options: PostFeedOptions) {
  try {
    await ensureInitialSeedData();

    const isTeacher = options.viewerRole === 'teacher';
    const conditions = [];

    if (!isTeacher) {
      // Students only ever see published posts, and secret posts only if they authored them
      conditions.push(eq(posts.status, 'published'));
      if (options.scope === 'secret') {
        conditions.push(
          and(eq(posts.isSecret, true), eq(posts.authorUid, options.viewerUid))
        );
      } else {
        conditions.push(
          or(eq(posts.isSecret, false), eq(posts.authorUid, options.viewerUid))
        );
      }
    } else {
      // Teacher scopes
      if (options.scope === 'secret') {
        conditions.push(eq(posts.isSecret, true));
      } else if (options.scope === 'hidden') {
        conditions.push(eq(posts.status, 'hidden'));
      } else if (options.scope === 'feed') {
        conditions.push(eq(posts.status, 'published'));
        conditions.push(eq(posts.isSecret, false));
      }
      // scope === 'all' returns all posts for teacher management
    }

    if (options.category && options.category !== '전체') {
      conditions.push(eq(posts.category, options.category));
    }

    if (options.authorUid) {
      conditions.push(eq(posts.authorUid, options.authorUid));
    }

    const postRows = await db
      .select({
        id: posts.id,
        authorUid: posts.authorUid,
        caption: posts.caption,
        category: posts.category,
        imageUrl: posts.imageUrl,
        isSecret: posts.isSecret,
        isPinned: posts.isPinned,
        status: posts.status,
        teacherNote: posts.teacherNote,
        reviewedByTeacher: posts.reviewedByTeacher,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        authorName: users.displayName,
        authorNumber: users.studentNumber,
        authorRole: users.role,
        authorAvatarColor: users.avatarColor,
      })
      .from(posts)
      .innerJoin(users, eq(posts.authorUid, users.uid))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(posts.isPinned), desc(posts.createdAt));

    if (postRows.length === 0) {
      return [];
    }

    const postIds = postRows.map((p) => p.id);

    const [commentRows, likeRows] = await Promise.all([
      db
        .select({
          id: comments.id,
          postId: comments.postId,
          authorUid: comments.authorUid,
          content: comments.content,
          createdAt: comments.createdAt,
          authorName: users.displayName,
          authorNumber: users.studentNumber,
          authorRole: users.role,
          authorAvatarColor: users.avatarColor,
        })
        .from(comments)
        .innerJoin(users, eq(comments.authorUid, users.uid))
        .where(inArray(comments.postId, postIds))
        .orderBy(comments.createdAt),
      db
        .select({
          postId: likes.postId,
          userUid: likes.userUid,
        })
        .from(likes)
        .where(inArray(likes.postId, postIds)),
    ]);

    const commentsByPost = new Map<number, typeof commentRows>();
    for (const c of commentRows) {
      const list = commentsByPost.get(c.postId) || [];
      list.push(c);
      commentsByPost.set(c.postId, list);
    }

    const likesByPost = new Map<number, string[]>();
    for (const l of likeRows) {
      const list = likesByPost.get(l.postId) || [];
      list.push(l.userUid);
      likesByPost.set(l.postId, list);
    }

    return postRows.map((row) => {
      const postLikes = likesByPost.get(row.id) || [];
      const postComments = commentsByPost.get(row.id) || [];
      return {
        ...row,
        likesCount: postLikes.length,
        likedByMe: postLikes.includes(options.viewerUid),
        comments: postComments,
      };
    });
  } catch (error) {
    console.error('Database query failed in listPostsForViewer:', error);
    throw new Error('게시물을 불러오는 중 문제가 발생했습니다.', { cause: error });
  }
}

export async function createMediaRecord(
  uploaderUid: string,
  mimeType: string,
  dataBase64: string
) {
  try {
    const [created] = await db
      .insert(media)
      .values({
        uploaderUid,
        mimeType,
        dataBase64,
      })
      .returning({ id: media.id });
    return created;
  } catch (error) {
    console.error('Database query failed in createMediaRecord:', error);
    throw new Error('사진을 저장하지 못했습니다.', { cause: error });
  }
}

export async function getMediaRecord(id: number) {
  try {
    const [record] = await db.select().from(media).where(eq(media.id, id));
    return record || null;
  } catch (error) {
    console.error('Database query failed in getMediaRecord:', error);
    throw new Error('사진을 불러오지 못했습니다.', { cause: error });
  }
}

export async function createPostRecord(input: {
  authorUid: string;
  caption: string;
  category: string;
  imageUrl: string | null;
  isSecret: boolean;
  isPinned: boolean;
}) {
  try {
    const [created] = await db
      .insert(posts)
      .values({
        authorUid: input.authorUid,
        caption: input.caption,
        category: input.category,
        imageUrl: input.imageUrl,
        isSecret: input.isSecret,
        isPinned: input.isPinned,
        status: 'published',
        reviewedByTeacher: false,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database query failed in createPostRecord:', error);
    throw new Error('게시물을 등록하지 못했습니다.', { cause: error });
  }
}

export async function getPostById(postId: number) {
  try {
    const [post] = await db.select().from(posts).where(eq(posts.id, postId));
    return post || null;
  } catch (error) {
    console.error('Database query failed in getPostById:', error);
    throw new Error('게시물을 조회하지 못했습니다.', { cause: error });
  }
}

export async function updatePostRecord(
  postId: number,
  updates: Partial<{
    caption: string;
    category: string;
    isSecret: boolean;
    isPinned: boolean;
    status: string;
    teacherNote: string | null;
    reviewedByTeacher: boolean;
  }>
) {
  try {
    const [updated] = await db
      .update(posts)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database query failed in updatePostRecord:', error);
    throw new Error('게시물을 수정하지 못했습니다.', { cause: error });
  }
}

export async function deletePostRecord(postId: number) {
  try {
    const [deleted] = await db
      .delete(posts)
      .where(eq(posts.id, postId))
      .returning({ id: posts.id });
    return deleted || null;
  } catch (error) {
    console.error('Database query failed in deletePostRecord:', error);
    throw new Error('게시물을 삭제하지 못했습니다.', { cause: error });
  }
}

export async function addCommentRecord(
  postId: number,
  authorUid: string,
  content: string
) {
  try {
    const [created] = await db
      .insert(comments)
      .values({ postId, authorUid, content })
      .returning();
    return created;
  } catch (error) {
    console.error('Database query failed in addCommentRecord:', error);
    throw new Error('댓글을 등록하지 못했습니다.', { cause: error });
  }
}

export async function getCommentById(commentId: number) {
  try {
    const [row] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, commentId));
    return row || null;
  } catch (error) {
    console.error('Database query failed in getCommentById:', error);
    throw new Error('댓글을 조회하지 못했습니다.', { cause: error });
  }
}

export async function deleteCommentRecord(commentId: number) {
  try {
    const [deleted] = await db
      .delete(comments)
      .where(eq(comments.id, commentId))
      .returning({ id: comments.id });
    return deleted || null;
  } catch (error) {
    console.error('Database query failed in deleteCommentRecord:', error);
    throw new Error('댓글을 삭제하지 못했습니다.', { cause: error });
  }
}

export async function togglePostLike(postId: number, userUid: string) {
  try {
    const [existing] = await db
      .select()
      .from(likes)
      .where(and(eq(likes.postId, postId), eq(likes.userUid, userUid)));

    let liked = false;
    if (existing) {
      await db
        .delete(likes)
        .where(and(eq(likes.postId, postId), eq(likes.userUid, userUid)));
      liked = false;
    } else {
      await db.insert(likes).values({ postId, userUid }).onConflictDoNothing();
      liked = true;
    }

    const [{ total }] = await db
      .select({ total: count() })
      .from(likes)
      .where(eq(likes.postId, postId));

    return { liked, likesCount: Number(total) };
  } catch (error) {
    console.error('Database query failed in togglePostLike:', error);
    throw new Error('좋아요 처리에 실패했습니다.', { cause: error });
  }
}

export async function listClassMembers(includeEmail: boolean) {
  try {
    await ensureInitialSeedData();

    const rows = await db
      .select({
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        studentNumber: users.studentNumber,
        role: users.role,
        avatarColor: users.avatarColor,
        bio: users.bio,
        createdAt: users.createdAt,
        postCount: sql<number>`count(${posts.id})::int`,
      })
      .from(users)
      .leftJoin(posts, eq(users.uid, posts.authorUid))
      .groupBy(users.id)
      .orderBy(users.role, users.studentNumber, users.displayName);

    return rows.map((row) => ({
      uid: row.uid,
      email: includeEmail ? row.email : undefined,
      displayName: row.displayName,
      studentNumber: row.studentNumber,
      role: row.role,
      avatarColor: row.avatarColor,
      bio: row.bio,
      createdAt: row.createdAt,
      postCount: row.postCount,
    }));
  } catch (error) {
    console.error('Database query failed in listClassMembers:', error);
    throw new Error('학급 멤버 목록을 불러오지 못했습니다.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<{
    displayName: string;
    studentNumber: number | null;
    bio: string;
    avatarColor: string;
    role: string;
  }>
) {
  try {
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, uid))
      .returning();
    return updated || null;
  } catch (error) {
    console.error('Database query failed in updateUserProfile:', error);
    throw new Error('프로필 정보를 수정하지 못했습니다.', { cause: error });
  }
}

export async function countTeachers(): Promise<number> {
  try {
    const [{ total }] = await db
      .select({ total: count() })
      .from(users)
      .where(eq(users.role, 'teacher'));
    return Number(total);
  } catch (error) {
    console.error('Database query failed in countTeachers:', error);
    throw new Error('교사 수를 확인하지 못했습니다.', { cause: error });
  }
}
