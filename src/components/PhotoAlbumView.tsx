import React, { useState } from 'react';
import { Heart, ImageOff, Lock, MessageCircle, X } from 'lucide-react';
import type { ClassPost, ClassUser } from '../types';
import { PostCard } from './PostCard';

interface PhotoAlbumViewProps {
  posts: ClassPost[];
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
}

export const PhotoAlbumView: React.FC<PhotoAlbumViewProps> = ({
  posts,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onUpdatePost,
  onDeletePost,
}) => {
  const photoPosts = posts.filter((p) => Boolean(p.imageUrl));
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const selectedPost =
    photoPosts.find((p) => p.id === selectedPostId) || null;

  if (photoPosts.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center space-y-2">
        <p className="text-base font-semibold text-slate-900">
          아직 등록된 학급 사진이 없습니다
        </p>
        <p className="text-sm text-slate-500">
          상단의 새 글 올리기 버튼으로 첫 번째 학급 사진을 공유해 보세요.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            우리 반 사진 앨범
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            총 {photoPosts.length}장의 사진이 모여 있어요
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {photoPosts.map((post) => (
          <AlbumTile
            key={post.id}
            post={post}
            onClick={() => setSelectedPostId(post.id)}
          />
        ))}
      </div>

      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setSelectedPostId(null)}
              className="sticky top-2 float-right z-30 mr-2 mt-2 min-w-[36px] min-h-[36px] rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-slate-900"
              aria-label="상세 보기 닫기"
            >
              <X className="w-4 h-4" />
            </button>
            <PostCard
              post={selectedPost}
              currentUser={currentUser}
              onToggleLike={onToggleLike}
              onAddComment={onAddComment}
              onDeleteComment={onDeleteComment}
              onUpdatePost={onUpdatePost}
              onDeletePost={async (id) => {
                await onDeletePost(id);
                setSelectedPostId(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const AlbumTile: React.FC<{ post: ClassPost; onClick: () => void }> = ({
  post,
  onClick,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative aspect-square rounded-xl overflow-hidden bg-blue-100 border border-blue-200/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      {!failed && post.imageUrl ? (
        <img
          src={post.imageUrl}
          alt={`${post.authorName}의 사진`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-blue-600">
          <ImageOff className="w-6 h-6" />
        </div>
      )}

      {post.isSecret && (
        <div className="absolute top-2 left-2 bg-slate-900/75 text-white px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1">
          <Lock className="w-3 h-3" />
          비밀
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2.5 text-white text-xs">
        <span className="font-medium truncate">{post.authorName}</span>
        <div className="flex items-center gap-2.5 tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 fill-white" />
            {post.likesCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5 fill-white" />
            {post.comments.length}
          </span>
        </div>
      </div>
    </button>
  );
};
