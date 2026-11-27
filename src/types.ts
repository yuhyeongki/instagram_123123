export type UserRole = 'teacher' | 'student';

export type PostCategory =
  | '일상'
  | '수업활동'
  | '독서'
  | '칭찬'
  | '고민상담'
  | '공지';

export type PostStatus = 'published' | 'hidden';

export type NavTab = 'feed' | 'secret' | 'album' | 'manage';

export interface ClassUser {
  id?: number;
  uid: string;
  email?: string;
  displayName: string;
  studentNumber: number | null;
  role: UserRole;
  avatarColor: string;
  bio: string;
  postCount?: number;
  createdAt?: string;
}

export interface PostComment {
  id: number;
  postId: number;
  authorUid: string;
  content: string;
  createdAt: string;
  authorName: string;
  authorNumber: number | null;
  authorRole: UserRole;
  authorAvatarColor: string;
}

export interface ClassPost {
  id: number;
  authorUid: string;
  caption: string;
  category: PostCategory | string;
  imageUrl: string | null;
  isSecret: boolean;
  isPinned: boolean;
  status: PostStatus | string;
  teacherNote: string | null;
  reviewedByTeacher: boolean;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  authorNumber: number | null;
  authorRole: UserRole;
  authorAvatarColor: string;
  likesCount: number;
  likedByMe: boolean;
  comments: PostComment[];
}
