import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MessageSquarePlus,
  Pin,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type { ClassPost, ClassUser } from '../types';
import { formatRelativeTime } from '../lib/api';
import { Avatar } from './Avatar';

interface TeacherManageViewProps {
  posts: ClassPost[];
  members: ClassUser[];
  currentUser: ClassUser;
  onUpdatePost: (
    postId: number,
    updates: {
      isPinned?: boolean;
      status?: 'published' | 'hidden';
      teacherNote?: string | null;
      reviewedByTeacher?: boolean;
    }
  ) => Promise<void>;
  onDeletePost: (postId: number) => Promise<void>;
  onUpdateMember: (
    uid: string,
    updates: {
      displayName?: string;
      studentNumber?: number | null;
      role?: 'teacher' | 'student';
    }
  ) => Promise<void>;
}

type PostFilter = 'all' | 'secret' | 'unreviewed' | 'hidden';

export const TeacherManageView: React.FC<TeacherManageViewProps> = ({
  posts,
  members,
  currentUser,
  onUpdatePost,
  onDeletePost,
  onUpdateMember,
}) => {
  const [subTab, setSubTab] = useState<'posts' | 'members'>('posts');
  const [postFilter, setPostFilter] = useState<PostFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNumber, setEditNumber] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalPosts = posts.length;
    const unreviewedSecrets = posts.filter(
      (p) => p.isSecret && !p.reviewedByTeacher
    ).length;
    const hiddenCount = posts.filter((p) => p.status === 'hidden').length;
    const studentCount = members.filter((m) => m.role === 'student').length;
    return { totalPosts, unreviewedSecrets, hiddenCount, studentCount };
  }, [posts, members]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (postFilter === 'secret' && !post.isSecret) return false;
      if (
        postFilter === 'unreviewed' &&
        !(post.isSecret && !post.reviewedByTeacher)
      ) {
        return false;
      }
      if (postFilter === 'hidden' && post.status !== 'hidden') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchAuthor = post.authorName.toLowerCase().includes(q);
        const matchCaption = post.caption.toLowerCase().includes(q);
        const matchCategory = post.category.toLowerCase().includes(q);
        if (!matchAuthor && !matchCaption && !matchCategory) return false;
      }
      return true;
    });
  }, [posts, postFilter, searchQuery]);

  const handleSaveReply = async (postId: number) => {
    await onUpdatePost(postId, {
      teacherNote: replyText.trim() || null,
      reviewedByTeacher: true,
    });
    setReplyTargetId(null);
    setReplyText('');
  };

  const handleSaveMember = async (uid: string) => {
    setMemberError(null);
    try {
      const parsedNum = editNumber.trim() ? Number(editNumber.trim()) : null;
      await onUpdateMember(uid, {
        displayName: editName.trim(),
        studentNumber:
          parsedNum && !Number.isNaN(parsedNum) ? parsedNum : null,
      });
      setEditingUid(null);
    } catch (err: unknown) {
      setMemberError(
        err instanceof Error ? err.message : '멤버 정보를 수정하지 못했습니다.'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary Strip */}
      <section className="bg-white rounded-2xl border border-blue-200/80 p-5 shadow-sm shadow-blue-950/5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              교사 학급 게시물 관리
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              학생들의 공개 게시물과 비밀글을 확인하고 고정·숨김·삭제·답변을 관리합니다.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-blue-50 rounded-xl border border-blue-100 self-start">
            <button
              type="button"
              onClick={() => setSubTab('posts')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'posts'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              게시물 관리
            </button>
            <button
              type="button"
              onClick={() => setSubTab('members')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                subTab === 'members'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              학급 멤버 ({members.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3.5">
            <p className="text-xs text-slate-500">전체 게시물</p>
            <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {stats.totalPosts}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3.5">
            <p className="text-xs text-indigo-700 font-medium">미확인 비밀글</p>
            <p className="text-xl font-bold text-indigo-950 mt-1 tabular-nums">
              {stats.unreviewedSecrets}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-3.5">
            <p className="text-xs text-amber-800 font-medium">숨김 처리됨</p>
            <p className="text-xl font-bold text-amber-950 mt-1 tabular-nums">
              {stats.hiddenCount}
            </p>
          </div>
          <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-3.5">
            <p className="text-xs text-slate-500">참여 학생</p>
            <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {stats.studentCount}명
            </p>
          </div>
        </div>
      </section>

      {subTab === 'posts' ? (
        <section className="space-y-3">
          {/* Filter + Search bar */}
          <div className="bg-white rounded-2xl border border-blue-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: 'all', label: '전체 보기' },
                  { id: 'secret', label: '비밀글만' },
                  { id: 'unreviewed', label: '미확인 비밀글' },
                  { id: 'hidden', label: '숨긴 글' },
                ] as { id: PostFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPostFilter(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    postFilter === item.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-blue-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="학생 이름 또는 내용 검색"
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-blue-200 text-xs text-slate-900 bg-blue-50/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center text-sm text-slate-500">
              조건에 해당하는 게시물이 없습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className={`bg-white rounded-2xl border p-4 space-y-3 ${
                    post.status === 'hidden'
                      ? 'border-amber-300 bg-amber-50/20'
                      : post.isSecret
                        ? 'border-indigo-200'
                        : 'border-blue-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt={`${post.authorName} 게시물 썸네일`}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-blue-100 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm text-slate-900">
                            {post.authorName}
                          </span>
                          <span className="text-xs text-slate-400 tabular-nums">
                            {post.authorNumber ? `${post.authorNumber}번 · ` : ''}
                            {post.category} · {formatRelativeTime(post.createdAt)}
                          </span>
                          {post.isSecret && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700">
                              <Lock className="w-3.5 h-3.5" />
                              비밀글
                            </span>
                          )}
                          {post.isPinned && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                              <Pin className="w-3.5 h-3.5" />
                              고정됨
                            </span>
                          )}
                          {post.status === 'hidden' && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                              <EyeOff className="w-3.5 h-3.5" />
                              숨김 상태
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 mt-1.5 line-clamp-2">
                          {post.caption || '(사진 게시물)'}
                        </p>
                        {post.teacherNote && (
                          <p className="text-xs text-blue-700 mt-1.5">
                            선생님 답글: {post.teacherNote}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {!post.isSecret && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePost(post.id, { isPinned: !post.isPinned })
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border transition-colors ${
                            post.isPinned
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          {post.isPinned ? '고정 해제' : '상단 고정'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePost(post.id, {
                            status:
                              post.status === 'hidden' ? 'published' : 'hidden',
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border transition-colors ${
                          post.status === 'hidden'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {post.status === 'hidden' ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            다시 공개
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            숨기기
                          </>
                        )}
                      </button>

                      {post.isSecret && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePost(post.id, {
                              reviewedByTeacher: !post.reviewedByTeacher,
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border transition-colors ${
                            post.reviewedByTeacher
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {post.reviewedByTeacher ? '확인됨' : '확인 완료'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setReplyTargetId(
                            replyTargetId === post.id ? null : post.id
                          );
                          setReplyText(post.teacherNote || '');
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 transition-colors"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        선생님 메모
                      </button>
                    </div>

                    <div>
                      {confirmDeleteId === post.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeletePost(post.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                          >
                            삭제 확정
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          삭제
                        </button>
                      )}
                    </div>
                  </div>

                  {replyTargetId === post.id && (
                    <div className="pt-2 space-y-2">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        rows={2}
                        maxLength={1000}
                        placeholder="학생에게 전할 선생님 메모나 답글을 입력하세요..."
                        className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReplyTargetId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveReply(post.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                        >
                          저장하기
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-blue-200/80 overflow-hidden">
          {memberError && (
            <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 text-xs text-red-700">
              {memberError}
            </div>
          )}
          <div className="divide-y divide-blue-100">
            {members.map((member) => {
              const isSelf = member.uid === currentUser.uid;
              const isEditingThis = editingUid === member.uid;
              return (
                <div
                  key={member.uid}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={member.displayName}
                      color={member.avatarColor}
                      isTeacher={member.role === 'teacher'}
                    />
                    <div className="min-w-0">
                      {isEditingThis ? (
                        <div className="flex items-center gap-2 flex-wrap">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            maxLength={30}
                            className="px-2.5 py-1 rounded-lg border border-blue-300 text-sm w-32"
                            placeholder="이름"
                          />
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={editNumber}
                            onChange={(e) => setEditNumber(e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-blue-300 text-sm w-20 tabular-nums"
                            placeholder="번호"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveMember(member.uid)}
                            className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUid(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-900">
                              {member.displayName}
                            </span>
                            <span className="text-xs font-medium text-blue-700 inline-flex items-center gap-1">
                              {member.role === 'teacher' && (
                                <ShieldCheck className="w-3.5 h-3.5" />
                              )}
                              {member.role === 'teacher' ? '교사' : '학생'}
                            </span>
                            {isSelf && (
                              <span className="text-xs text-slate-400">· 나</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 truncate tabular-nums">
                            {member.studentNumber
                              ? `${member.studentNumber}번 · `
                              : ''}
                            게시물 {member.postCount ?? 0}개
                            {member.email ? ` · ${member.email}` : ''}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {!isEditingThis && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUid(member.uid);
                          setEditName(member.displayName);
                          setEditNumber(
                            member.studentNumber ? String(member.studentNumber) : ''
                          );
                          setMemberError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-blue-50"
                      >
                        이름/번호 수정
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={async () => {
                            setMemberError(null);
                            try {
                              await onUpdateMember(member.uid, {
                                role:
                                  member.role === 'teacher'
                                    ? 'student'
                                    : 'teacher',
                              });
                            } catch (err: unknown) {
                              setMemberError(
                                err instanceof Error
                                  ? err.message
                                  : '권한 변경에 실패했습니다.'
                              );
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            member.role === 'teacher'
                              ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                              : 'border-blue-200 text-blue-700 hover:bg-blue-50'
                          }`}
                        >
                          {member.role === 'teacher'
                            ? '학생으로 변경'
                            : '교사 권한 부여'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
