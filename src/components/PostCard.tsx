import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  ImageOff,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { ClassPost, ClassUser } from '../types';
import { formatRelativeTime } from '../lib/api';
import { Avatar } from './Avatar';

interface PostCardProps {
  post: ClassPost;
  currentUser: ClassUser;
  onToggleLike: (postId: number) => Promise<void>;
  onAddComment: (postId: number, content: string) => Promise<void>;
  onDeleteComment: (postId: number, commentId: number) => Promise<void>;
  onUpdatePost: (
    postId: number,
    updates: {
      caption?: string;
      isPinned?: boolean;
      status?: 'published' | 'hidden';
      teacherNote?: string | null;
      reviewedByTeacher?: boolean;
      isSecret?: boolean;
    }
  ) => Promise<void>;
  onDeletePost: (postId: number) => Promise<void>;
  onSelectAuthor?: (uid: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onUpdatePost,
  onDeletePost,
  onSelectAuthor,
}) => {
  const isTeacher = currentUser.role === 'teacher';
  const isAuthor = post.authorUid === currentUser.uid;
  const canModify = isTeacher || isAuthor;

  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);
  const [editSecret, setEditSecret] = useState(post.isSecret);
  const [savingEdit, setSavingEdit] = useState(false);

  const [showComments, setShowComments] = useState(post.comments.length > 0);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [showTeacherReplyBox, setShowTeacherReplyBox] = useState(false);
  const [teacherNoteText, setTeacherNoteText] = useState(post.teacherNote || '');
  const [savingNote, setSavingNote] = useState(false);

  const [imageFailed, setImageFailed] = useState(false);
  const [heartPop, setHeartPop] = useState(false);

  const handleDoubleClickMedia = async () => {
    setHeartPop(true);
    setTimeout(() => setHeartPop(false), 600);
    if (!post.likedByMe) {
      await onToggleLike(post.id);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onAddComment(post.id, trimmed);
      setCommentText('');
      setShowComments(true);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSaveEdit = async () => {
    if (savingEdit) return;
    setSavingEdit(true);
    try {
      await onUpdatePost(post.id, {
        caption: editCaption.trim(),
        isSecret: editSecret,
      });
      setIsEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveTeacherNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingNote) return;
    setSavingNote(true);
    try {
      await onUpdatePost(post.id, {
        teacherNote: teacherNoteText.trim() || null,
        reviewedByTeacher: true,
      });
      setShowTeacherReplyBox(false);
    } finally {
      setSavingNote(false);
    }
  };

  const authorMeta = [
    post.authorRole === 'teacher'
      ? '담임교사'
      : post.authorNumber
        ? `${post.authorNumber}번`
        : '학생',
    post.category,
    formatRelativeTime(post.createdAt),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article
      className={`bg-white rounded-2xl border transition-colors ${
        post.status === 'hidden'
          ? 'border-amber-300 bg-amber-50/30'
          : post.isSecret
            ? 'border-indigo-200 shadow-sm shadow-blue-950/5'
            : 'border-blue-200/80 shadow-sm shadow-blue-950/5'
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectAuthor?.(post.authorUid)}
            className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label={`${post.authorName} 게시물 보기`}
          >
            <Avatar
              name={post.authorName}
              color={post.authorAvatarColor}
              isTeacher={post.authorRole === 'teacher'}
              hasRing={post.authorRole === 'teacher' || post.isPinned}
            />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onSelectAuthor?.(post.authorUid)}
                className="font-semibold text-slate-900 text-[15px] hover:text-blue-700 transition-colors truncate"
              >
                {post.authorName}
              </button>
              {post.isPinned && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                  <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                  상단 고정
                </span>
              )}
              {post.isSecret && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  선생님께만 비밀글
                </span>
              )}
              {post.status === 'hidden' && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  교사 숨김 처리됨
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5 tabular-nums">
              {authorMeta}
            </p>
          </div>
        </div>

        {canModify && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setConfirmDelete(false);
              }}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="게시물 메뉴 열기"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-11 z-20 w-48 bg-white border border-blue-200 rounded-xl shadow-lg py-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setEditCaption(post.caption);
                    setEditSecret(post.isSecret);
                    setIsEditing(true);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-blue-50 transition-colors"
                >
                  <Pencil className="w-4 h-4 text-slate-500" />
                  글 수정하기
                </button>

                {isTeacher && !post.isSecret && (
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await onUpdatePost(post.id, { isPinned: !post.isPinned });
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-blue-50 transition-colors"
                  >
                    <Pin className="w-4 h-4 text-blue-600" />
                    {post.isPinned ? '고정 해제' : '피드 상단에 고정'}
                  </button>
                )}

                {isTeacher && (
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await onUpdatePost(post.id, {
                        status: post.status === 'hidden' ? 'published' : 'hidden',
                      });
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-slate-700 hover:bg-blue-50 transition-colors"
                  >
                    {post.status === 'hidden' ? (
                      <>
                        <Eye className="w-4 h-4 text-blue-600" />
                        학급 피드에 다시 공개
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4 text-amber-600" />
                        게시물 숨기기
                      </>
                    )}
                  </button>
                )}

                <div className="my-1 border-t border-slate-100" />

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    게시물 삭제
                  </button>
                ) : (
                  <div className="px-3 py-2 bg-red-50/80 space-y-2">
                    <p className="text-xs font-medium text-red-700">
                      정말 삭제할까요?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false);
                          await onDeletePost(post.id);
                        }}
                        className="flex-1 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                      >
                        삭제 확인
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
                      >
                        취소
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Media Area */}
      {post.imageUrl && (
        <div
          className="relative bg-blue-50/60 border-y border-blue-100 overflow-hidden select-none cursor-pointer"
          onDoubleClick={handleDoubleClickMedia}
        >
          {!imageFailed ? (
            <img
              src={post.imageUrl}
              alt={`${post.authorName}의 학급 게시물 사진`}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-full max-h-[540px] object-cover block"
            />
          ) : (
            <div className="w-full h-64 bg-gradient-to-br from-blue-100 via-sky-50 to-indigo-100 flex flex-col items-center justify-center gap-2 text-blue-700 px-6 text-center">
              <ImageOff className="w-8 h-8 opacity-75" aria-hidden="true" />
              <p className="text-sm font-medium">사진을 불러오지 못했습니다</p>
            </div>
          )}

          {heartPop && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Heart className="w-20 h-20 text-white fill-white drop-shadow-lg animate-ping" />
            </div>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg px-1.5 -ml-1.5 ${
              post.likedByMe
                ? 'text-blue-600'
                : 'text-slate-600 hover:text-blue-600'
            }`}
            aria-label={post.likedByMe ? '좋아요 취소' : '좋아요'}
          >
            <Heart
              className={`w-5 h-5 transition-transform active:scale-90 ${
                post.likedByMe ? 'fill-blue-600 text-blue-600' : ''
              }`}
            />
            <span className="tabular-nums">{post.likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((prev) => !prev)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg px-1.5"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="tabular-nums">{post.comments.length}</span>
          </button>
        </div>

        {isTeacher && post.isSecret && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdatePost(post.id, {
                  reviewedByTeacher: !post.reviewedByTeacher,
                })
              }
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                post.reviewedByTeacher
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {post.reviewedByTeacher ? '확인 완료됨' : '확인 표시'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTeacherNoteText(post.teacherNote || '');
                setShowTeacherReplyBox((prev) => !prev);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              선생님 답글
            </button>
          </div>
        )}
      </div>

      {/* Caption / Edit Form */}
      <div className="px-4 pb-3">
        {isEditing ? (
          <div className="space-y-3 bg-blue-50/70 border border-blue-200 rounded-xl p-3.5">
            <textarea
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="내용을 수정하세요..."
            />
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editSecret}
                  onChange={(e) => setEditSecret(e.target.checked)}
                  className="rounded border-blue-300 text-blue-600 focus:ring-blue-600"
                />
                선생님께만 비밀글로 전환
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={handleSaveEdit}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  저장
                </button>
              </div>
            </div>
          </div>
        ) : post.caption ? (
          !post.imageUrl ? (
            <div
              className={`rounded-xl p-4 border ${
                post.isSecret
                  ? 'bg-indigo-50/60 border-indigo-200/80'
                  : 'bg-blue-50/60 border-blue-100'
              }`}
            >
              <p className="text-[15px] leading-relaxed text-slate-900 whitespace-pre-wrap">
                {post.caption}
              </p>
            </div>
          ) : (
            <p className="text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap">
              <span className="font-semibold text-slate-900 mr-2">
                {post.authorName}
              </span>
              {post.caption}
            </p>
          )
        ) : null}

        {/* Teacher Secret Note / Official Reply */}
        {post.teacherNote && !showTeacherReplyBox && (
          <div className="mt-3 rounded-xl bg-blue-50 border border-blue-200 p-3.5">
            <p className="text-xs font-semibold text-blue-800 mb-1">
              담임선생님 답글
            </p>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {post.teacherNote}
            </p>
          </div>
        )}

        {showTeacherReplyBox && isTeacher && (
          <form
            onSubmit={handleSaveTeacherNote}
            className="mt-3 rounded-xl bg-blue-50 border border-blue-200 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-800">
                선생님 비밀 답글 작성
              </span>
              <button
                type="button"
                onClick={() => setShowTeacherReplyBox(false)}
                className="text-slate-500 hover:text-slate-800"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={teacherNoteText}
              onChange={(e) => setTeacherNoteText(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="학생에게 따뜻한 답변을 남겨주세요..."
              className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={savingNote}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-60"
              >
                답글 저장
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="px-4 pb-4 pt-2 border-t border-blue-100/80 space-y-3">
          {post.comments.length > 0 && (
            <ul className="space-y-2">
              {post.comments.map((comment) => {
                const canDeleteComment =
                  isTeacher || comment.authorUid === currentUser.uid;
                return (
                  <li
                    key={comment.id}
                    className="flex items-start justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 mr-1.5">
                        {comment.authorName}
                      </span>
                      {comment.authorRole === 'teacher' && (
                        <span className="text-xs font-medium text-blue-700 mr-1.5">
                          선생님
                        </span>
                      )}
                      <span className="text-slate-700 break-words">
                        {comment.content}
                      </span>
                      <span className="ml-2 text-xs text-slate-400 tabular-nums">
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    {canDeleteComment && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(post.id, comment.id)}
                        className="shrink-0 text-slate-400 hover:text-red-600 p-1 rounded transition-colors"
                        aria-label="댓글 삭제"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={500}
              placeholder={
                post.isSecret
                  ? '선생님과 나누는 댓글을 입력하세요...'
                  : '따뜻한 댓글을 남겨보세요...'
              }
              className="flex-1 min-w-0 bg-blue-50/70 border border-blue-200/80 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={!commentText.trim() || submittingComment}
              className="min-h-[38px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors shrink-0 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              등록
            </button>
          </form>
        </div>
      )}
    </article>
  );
};
