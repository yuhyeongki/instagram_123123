import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Grid3X3,
  Home,
  Lock,
  LogOut,
  Pin,
  Plus,
  Settings,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import { authFetch, parseApiJson } from './lib/api';
import type {
  ClassPost,
  ClassUser,
  NavTab,
  PostCategory,
} from './types';
import { Avatar } from './components/Avatar';
import { CreatePostModal } from './components/CreatePostModal';
import { LoginView } from './components/LoginView';
import { PhotoAlbumView } from './components/PhotoAlbumView';
import { PostCard } from './components/PostCard';
import { ProfileEditModal } from './components/ProfileEditModal';
import { TeacherManageView } from './components/TeacherManageView';

const FEED_CATEGORIES = ['전체', '공지', '수업활동', '일상', '독서', '칭찬'];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<ClassUser | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [filterAuthorUid, setFilterAuthorUid] = useState<string | null>(null);

  const [posts, setPosts] = useState<ClassPost[]>([]);
  const [members, setMembers] = useState<ClassUser[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createDefaultSecret, setCreateDefaultSecret] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const loadClassroomData = useCallback(async (user: ClassUser) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const scope = user.role === 'teacher' ? 'all' : 'feed';
      const [postsRes, membersRes] = await Promise.all([
        authFetch(`/api/posts?scope=${scope}`),
        authFetch('/api/users'),
      ]);
      const postsData = await parseApiJson<{ posts: ClassPost[] }>(postsRes);
      const membersData = await parseApiJson<{ members: ClassUser[] }>(membersRes);
      setPosts(postsData.posts);
      setMembers(membersData.members);
    } catch (err: unknown) {
      setDataError(
        err instanceof Error ? err.message : '학급 데이터를 불러오지 못했습니다.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setPosts([]);
        setMembers([]);
        setAuthReady(true);
        return;
      }

      try {
        const res = await authFetch('/api/me');
        const data = await parseApiJson<{ user: ClassUser }>(res);
        setCurrentUser(data.user);
        setLoginError(null);
        await loadClassroomData(data.user);
      } catch (err: unknown) {
        setLoginError(
          err instanceof Error
            ? err.message
            : '계정 정보를 확인하지 못했습니다.'
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [loadClassroomData]);

  const handleSignIn = async () => {
    setLoginError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : '로그인에 실패했습니다.';
      if (!msg.includes('popup-closed-by-user')) {
        setLoginError('Google 로그인 중 문제가 발생했습니다. 다시 시도해 주세요.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('feed');
    setSelectedCategory('전체');
    setFilterAuthorUid(null);
  };

  const handleCreatePost = async (payload: {
    caption: string;
    category: PostCategory;
    imageUrl: string | null;
    isSecret: boolean;
    isPinned: boolean;
  }) => {
    const res = await authFetch('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await parseApiJson(res);
    if (currentUser) {
      await loadClassroomData(currentUser);
      if (payload.isSecret) {
        setActiveTab('secret');
      }
    }
  };

  const handleToggleLike = async (postId: number) => {
    const res = await authFetch(`/api/posts/${postId}/like`, {
      method: 'POST',
    });
    const data = await parseApiJson<{ liked: boolean; likesCount: number }>(
      res
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: data.liked, likesCount: data.likesCount }
          : p
      )
    );
  };

  const handleAddComment = async (postId: number, content: string) => {
    const res = await authFetch(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    const data = await parseApiJson<{
      comment: ClassPost['comments'][number];
    }>(res);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: [...p.comments, data.comment] }
          : p
      )
    );
  };

  const handleDeleteComment = async (postId: number, commentId: number) => {
    const res = await authFetch(`/api/comments/${commentId}`, {
      method: 'DELETE',
    });
    await parseApiJson(res);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
          : p
      )
    );
  };

  const handleUpdatePost = async (
    postId: number,
    updates: {
      caption?: string;
      isPinned?: boolean;
      status?: 'published' | 'hidden';
      teacherNote?: string | null;
      reviewedByTeacher?: boolean;
      isSecret?: boolean;
    }
  ) => {
    const res = await authFetch(`/api/posts/${postId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    await parseApiJson(res);
    if (currentUser) {
      await loadClassroomData(currentUser);
    }
  };

  const handleDeletePost = async (postId: number) => {
    const res = await authFetch(`/api/posts/${postId}`, {
      method: 'DELETE',
    });
    await parseApiJson(res);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    studentNumber: number | null;
    bio: string;
    avatarColor: string;
  }) => {
    const res = await authFetch('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const data = await parseApiJson<{ user: ClassUser }>(res);
    setCurrentUser(data.user);
    await loadClassroomData(data.user);
  };

  const handleUpdateMember = async (
    uid: string,
    updates: {
      displayName?: string;
      studentNumber?: number | null;
      role?: 'teacher' | 'student';
    }
  ) => {
    const res = await authFetch(`/api/users/${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    await parseApiJson(res);
    if (currentUser) {
      await loadClassroomData(currentUser);
    }
  };

  const publicFeedPosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.isSecret) return false;
      if (p.status !== 'published') return false;
      if (selectedCategory !== '전체' && p.category !== selectedCategory) {
        return false;
      }
      if (filterAuthorUid && p.authorUid !== filterAuthorUid) {
        return false;
      }
      return true;
    });
  }, [posts, selectedCategory, filterAuthorUid]);

  const secretPosts = useMemo(() => {
    return posts.filter((p) => {
      if (!p.isSecret) return false;
      if (currentUser?.role !== 'teacher' && p.status !== 'published') {
        return false;
      }
      return true;
    });
  }, [posts, currentUser]);

  const pinnedPosts = useMemo(
    () =>
      posts.filter(
        (p) => p.isPinned && !p.isSecret && p.status === 'published'
      ),
    [posts]
  );

  const albumPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.status === 'published' &&
          (!p.isSecret ||
            currentUser?.role === 'teacher' ||
            p.authorUid === currentUser?.uid)
      ),
    [posts, currentUser]
  );

  const unreviewedSecretCount = useMemo(
    () => posts.filter((p) => p.isSecret && !p.reviewedByTeacher).length,
    [posts]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white border border-blue-200 rounded-2xl px-6 py-4 text-sm font-medium text-blue-800 shadow-sm">
          학급 교실로 입장하는 중...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView onSignIn={handleSignIn} error={loginError} />;
  }

  const isTeacher = currentUser.role === 'teacher';
  const filteredAuthorName = filterAuthorUid
    ? members.find((m) => m.uid === filterAuthorUid)?.displayName || '선택한 친구'
    : null;

  return (
    <div className="min-h-screen pb-20 md:pb-12">
      {/* Top Bar Contract: 3-zone single row */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-blue-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('feed');
              setFilterAuthorUid(null);
            }}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-blue-700 whitespace-nowrap shrink-0"
          >
            파란반 클래스그램
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'feed'
                  ? 'text-blue-700 border-blue-600 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              전체 피드
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('secret')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'secret'
                  ? 'text-blue-700 border-blue-600 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              비밀 우체통
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('album')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'album'
                  ? 'text-blue-700 border-blue-600 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              우리 반 앨범
            </button>
            {isTeacher ? (
              <button
                type="button"
                onClick={() => setActiveTab('manage')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === 'manage'
                    ? 'text-blue-700 border-blue-600 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                교사 관리
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="py-1 border-b-2 border-transparent hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                내 프로필
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setCreateDefaultSecret(activeTab === 'secret');
                setShowCreateModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm shadow-blue-600/20 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              새 글 올리기
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Column Classroom Container */}
      <main
        id="top"
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Sidebar: Classroom Info & My Profile */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-22">
          <div className="bg-white rounded-2xl border border-blue-200/80 overflow-hidden shadow-sm shadow-blue-950/5">
            <div className="h-24 bg-blue-700 relative overflow-hidden">
              <img
                src="/src/assets/images/class_banner_blue_1795761869373.jpg"
                alt="파란반 교실 배너"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-950/75 via-blue-950/25 to-transparent flex items-end p-3.5">
                <p className="text-white text-xs font-semibold">
                  파란반 학급 커뮤니티
                </p>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar
                  name={currentUser.displayName}
                  color={currentUser.avatarColor}
                  isTeacher={isTeacher}
                  hasRing
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-slate-900 text-sm truncate">
                      {currentUser.displayName}
                    </p>
                    {isTeacher && (
                      <ShieldCheck
                        className="w-4 h-4 text-blue-600 shrink-0"
                        aria-label="교사 계정"
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {isTeacher
                      ? '담임교사'
                      : currentUser.studentNumber
                        ? `${currentUser.studentNumber}번 · 학생`
                        : '학생'}
                  </p>
                </div>
              </div>

              {currentUser.bio && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {currentUser.bio}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-blue-100 text-center">
                <div>
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {posts.filter((p) => !p.isSecret && p.status === 'published').length}
                  </p>
                  <p className="text-[11px] text-slate-500">전체 글</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-indigo-700 tabular-nums">
                    {secretPosts.length}
                  </p>
                  <p className="text-[11px] text-slate-500">비밀글</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {members.length}
                  </p>
                  <p className="text-[11px] text-slate-500">반 친구</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="flex-1 py-2 px-3 rounded-xl border border-blue-200 text-xs font-medium text-slate-700 hover:bg-blue-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  프로필 설정
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="py-2 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center gap-1 transition-colors"
                  aria-label="로그아웃"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  나가기
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Main Column */}
        <section
          className={`${
            activeTab === 'manage' ? 'lg:col-span-9' : 'lg:col-span-6'
          } space-y-4`}
        >
          {dataError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl p-4 flex items-center justify-between gap-3">
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => loadClassroomData(currentUser)}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold hover:bg-red-100 shrink-0"
              >
                다시 불러오기
              </button>
            </div>
          )}

          {activeTab === 'feed' && (
            <>
              {/* Classmates Story Strip */}
              <div className="bg-white rounded-2xl border border-blue-200/80 p-3.5 shadow-sm shadow-blue-950/5">
                <div className="flex items-center gap-3.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setFilterAuthorUid(null)}
                    className="flex flex-col items-center gap-1.5 shrink-0 min-w-[56px]"
                  >
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                        filterAuthorUid === null
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400'
                      }`}
                    >
                      전체
                    </div>
                    <span className="text-[11px] font-medium text-slate-700">
                      우리 반
                    </span>
                  </button>

                  {members.map((member) => {
                    const selected = filterAuthorUid === member.uid;
                    return (
                      <button
                        key={member.uid}
                        type="button"
                        onClick={() =>
                          setFilterAuthorUid(selected ? null : member.uid)
                        }
                        className="flex flex-col items-center gap-1.5 shrink-0 min-w-[56px]"
                      >
                        <div
                          className={`rounded-full p-0.5 ${
                            selected ? 'ring-2 ring-blue-600' : ''
                          }`}
                        >
                          <Avatar
                            name={member.displayName}
                            color={member.avatarColor}
                            isTeacher={member.role === 'teacher'}
                            hasRing={member.role === 'teacher'}
                          />
                        </div>
                        <span
                          className={`text-[11px] max-w-[60px] truncate ${
                            selected
                              ? 'font-bold text-blue-700'
                              : 'font-medium text-slate-600'
                          }`}
                        >
                          {member.displayName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category Segmented Filter */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-1 p-1 bg-white/85 border border-blue-200/80 rounded-xl overflow-x-auto max-w-full">
                  {FEED_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selectedCategory === cat
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-blue-50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {filteredAuthorName && (
                  <button
                    type="button"
                    onClick={() => setFilterAuthorUid(null)}
                    className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                  >
                    {filteredAuthorName} 글만 보는 중 · 전체 보기
                  </button>
                )}
              </div>

              {/* Feed Posts */}
              {loadingData && posts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center text-sm text-slate-500">
                  학급 피드를 불러오는 중입니다...
                </div>
              ) : publicFeedPosts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center space-y-3">
                  <p className="text-base font-semibold text-slate-900">
                    아직 올라온 게시물이 없어요
                  </p>
                  <p className="text-sm text-slate-500">
                    오늘 수업 사진이나 반 친구들과 나누고 싶은 이야기를 올려보세요.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateDefaultSecret(false);
                      setShowCreateModal(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    첫 게시물 올리기
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {publicFeedPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onToggleLike={handleToggleLike}
                      onAddComment={handleAddComment}
                      onDeleteComment={handleDeleteComment}
                      onUpdatePost={handleUpdatePost}
                      onDeletePost={handleDeletePost}
                      onSelectAuthor={(uid) =>
                        setFilterAuthorUid((prev) => (prev === uid ? null : uid))
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'secret' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-indigo-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm shadow-blue-950/5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-indigo-800">
                    <Lock className="w-4 h-4" />
                    <h2 className="font-display text-lg font-bold">
                      선생님께만 비밀 우체통
                    </h2>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isTeacher
                      ? '학생들이 선생님께만 보낸 비밀글 목록입니다. 확인 표시를 하거나 따뜻한 답글을 남길 수 있습니다.'
                      : '내가 쓴 비밀글은 다른 친구들에게 보이지 않으며, 오직 담임선생님과 나만 읽을 수 있습니다.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCreateDefaultSecret(true);
                    setShowCreateModal(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  비밀글 쓰기
                </button>
              </div>

              {secretPosts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center space-y-2">
                  <p className="text-base font-semibold text-slate-900">
                    {isTeacher
                      ? '도착한 비밀글이 아직 없습니다'
                      : '아직 보낸 비밀글이 없어요'}
                  </p>
                  <p className="text-sm text-slate-500">
                    고민 상담이나 선생님께만 전하고 싶은 이야기가 있을 때 이용해 보세요.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {secretPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onToggleLike={handleToggleLike}
                      onAddComment={handleAddComment}
                      onDeleteComment={handleDeleteComment}
                      onUpdatePost={handleUpdatePost}
                      onDeletePost={handleDeletePost}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'album' && (
            <PhotoAlbumView
              posts={albumPosts}
              currentUser={currentUser}
              onToggleLike={handleToggleLike}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              onUpdatePost={handleUpdatePost}
              onDeletePost={handleDeletePost}
            />
          )}

          {activeTab === 'manage' && isTeacher && (
            <TeacherManageView
              posts={posts}
              members={members}
              currentUser={currentUser}
              onUpdatePost={handleUpdatePost}
              onDeletePost={handleDeletePost}
              onUpdateMember={handleUpdateMember}
            />
          )}
        </section>

        {/* Right Sidebar: Secret Mailbox Callout & Pinned Notices */}
        {activeTab !== 'manage' && (
          <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-22">
            <div className="bg-white rounded-2xl border border-indigo-200/90 p-4 space-y-3 shadow-sm shadow-blue-950/5">
              <div className="flex items-center gap-2 text-indigo-800">
                <Lock className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-sm font-bold">
                  비밀글 보호 시스템
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                선생님께 전하고 싶은 고민이나 사진은 비밀글로 올려보세요. 다른 학생은 볼 수 없고 선생님만 확인할 수 있습니다.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCreateDefaultSecret(true);
                  setShowCreateModal(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold transition-colors"
              >
                선생님께 비밀글 보내기
              </button>
            </div>

            {isTeacher && (
              <div className="bg-white rounded-2xl border border-blue-200 p-4 space-y-3 shadow-sm shadow-blue-950/5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    교사 빠른 관리
                  </h3>
                  <span className="text-xs font-semibold text-indigo-700 tabular-nums">
                    미확인 {unreviewedSecretCount}건
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  학생 게시물의 고정, 숨김, 삭제와 학급 멤버 권한을 한눈에 관리할 수 있습니다.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('manage')}
                  className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                >
                  교사 관리 열기
                </button>
              </div>
            )}

            {pinnedPosts.length > 0 && (
              <div className="bg-white rounded-2xl border border-blue-200/80 p-4 space-y-3 shadow-sm shadow-blue-950/5">
                <div className="flex items-center gap-2 text-blue-700">
                  <Pin className="w-4 h-4 shrink-0" />
                  <h3 className="font-display text-sm font-bold">
                    고정된 학급 공지
                  </h3>
                </div>
                <ul className="space-y-2.5">
                  {pinnedPosts.slice(0, 3).map((notice) => (
                    <li
                      key={notice.id}
                      className="text-xs text-slate-700 leading-relaxed border-t border-blue-100 pt-2 first:border-t-0 first:pt-0"
                    >
                      <p className="font-semibold text-slate-900">
                        {notice.authorName}
                      </p>
                      <p className="line-clamp-3 mt-0.5 text-slate-600">
                        {notice.caption}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (under 15% viewport height) */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-blue-200"
      >
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'feed' ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-medium">피드</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('secret')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'secret' ? 'text-indigo-600' : 'text-slate-500'
            }`}
          >
            <Lock className="w-5 h-5" />
            <span className="text-[11px] font-medium">비밀글</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('album')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'album' ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Grid3X3 className="w-5 h-5" />
            <span className="text-[11px] font-medium">앨범</span>
          </button>

          {isTeacher ? (
            <button
              type="button"
              onClick={() => setActiveTab('manage')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                activeTab === 'manage' ? 'text-blue-600' : 'text-slate-500'
              }`}
            >
              <UserCog className="w-5 h-5" />
              <span className="text-[11px] font-medium">교사관리</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-slate-500"
            >
              <Settings className="w-5 h-5" />
              <span className="text-[11px] font-medium">내정보</span>
            </button>
          )}
        </div>
      </nav>

      {/* Modals */}
      {showCreateModal && (
        <CreatePostModal
          currentUser={currentUser}
          defaultSecret={createDefaultSecret}
          onClose={() => setShowCreateModal(false)}
          onCreatePost={handleCreatePost}
        />
      )}

      {showProfileModal && (
        <ProfileEditModal
          user={currentUser}
          onClose={() => setShowProfileModal(false)}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
