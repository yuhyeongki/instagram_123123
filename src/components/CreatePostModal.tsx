import React, { useRef, useState } from 'react';
import { Globe, ImagePlus, Lock, Pin, Upload, X } from 'lucide-react';
import type { ClassUser, PostCategory } from '../types';
import { compressAndUploadImage } from '../lib/api';

interface CreatePostModalProps {
  currentUser: ClassUser;
  defaultSecret?: boolean;
  onClose: () => void;
  onCreatePost: (payload: {
    caption: string;
    category: PostCategory;
    imageUrl: string | null;
    isSecret: boolean;
    isPinned: boolean;
  }) => Promise<void>;
}

const STUDENT_CATEGORIES: PostCategory[] = [
  '일상',
  '수업활동',
  '독서',
  '칭찬',
  '고민상담',
];

const TEACHER_CATEGORIES: PostCategory[] = [
  '공지',
  '수업활동',
  '일상',
  '독서',
  '칭찬',
  '고민상담',
];

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  currentUser,
  defaultSecret = false,
  onClose,
  onCreatePost,
}) => {
  const isTeacher = currentUser.role === 'teacher';
  const categories = isTeacher ? TEACHER_CATEGORIES : STUDENT_CATEGORIES;

  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<PostCategory>(
    defaultSecret ? '고민상담' : isTeacher ? '공지' : '일상'
  );
  const [isSecret, setIsSecret] = useState(defaultSecret);
  const [isPinned, setIsPinned] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim() && !selectedFile) {
      setErrorMsg('사진을 선택하거나 글 내용을 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      let uploadedUrl: string | null = null;
      if (selectedFile) {
        uploadedUrl = await compressAndUploadImage(selectedFile);
      }

      await onCreatePost({
        caption: caption.trim(),
        category,
        imageUrl: uploadedUrl,
        isSecret,
        isPinned: isTeacher && !isSecret ? isPinned : false,
      });
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : '게시물을 올리지 못했습니다.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-title"
    >
      <div className="bg-white w-full max-w-xl rounded-2xl border border-blue-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-blue-100">
          <h2
            id="create-post-title"
            className="font-display text-lg font-bold text-slate-900"
          >
            새 게시물 만들기
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-blue-50 transition-colors"
            aria-label="창 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          {/* Visibility selector */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              공개 범위 선택
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsSecret(false)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  !isSecret
                    ? 'bg-blue-50 border-blue-600 text-blue-950'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Globe
                    className={`w-4 h-4 ${
                      !isSecret ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  전체 학급 피드
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  우리 반 친구들과 선생님 모두 볼 수 있어요.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSecret(true);
                  setIsPinned(false);
                }}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  isSecret
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Lock
                    className={`w-4 h-4 ${
                      isSecret ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  선생님께만 비밀글
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  다른 친구는 볼 수 없고 선생님과 나만 봐요.
                </p>
              </button>
            </div>
          </div>

          {/* Photo upload */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              사진 업로드 (선택)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            {previewUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-blue-200 bg-blue-50">
                <img
                  src={previewUrl}
                  alt="업로드 미리보기"
                  className="w-full max-h-64 object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-medium inline-flex items-center gap-1 hover:bg-slate-900"
                >
                  <X className="w-3.5 h-3.5" />
                  사진 지우기
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 px-4 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 transition-colors flex flex-col items-center justify-center gap-2 text-blue-700"
              >
                <ImagePlus className="w-7 h-7" />
                <span className="text-sm font-semibold">
                  사진 선택하기 (JPG, PNG, WebP)
                </span>
                <span className="text-xs text-slate-500">
                  사진 없이 글만 올릴 수도 있어요
                </span>
              </button>
            )}
          </div>

          {/* Category segmented buttons */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              주제 선택
            </span>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    category === cat
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-50 text-slate-700 hover:bg-blue-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Caption textarea */}
          <div className="space-y-2">
            <label
              htmlFor="post-caption"
              className="block text-xs font-semibold text-slate-700"
            >
              이야기 쓰기
            </label>
            <textarea
              id="post-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder={
                isSecret
                  ? '선생님께 전하고 싶은 고민이나 비밀 이야기를 편하게 적어보세요...'
                  : '오늘 우리 반에서 있었던 즐거운 이야기나 사진 설명을 적어보세요...'
              }
              className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>{isSecret ? '선생님께만 전달됩니다' : '학급 피드에 게시됩니다'}</span>
              <span>{caption.length} / 2,000</span>
            </div>
          </div>

          {/* Teacher pin option */}
          {isTeacher && !isSecret && (
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50/70 border border-blue-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded border-blue-300 text-blue-600 focus:ring-blue-600"
              />
              <Pin className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-sm font-medium text-slate-800">
                학급 피드 상단에 공지로 고정하기
              </span>
            </label>
          )}

          {errorMsg && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
            >
              <Upload className="w-4 h-4" />
              {submitting ? '올리는 중...' : isSecret ? '비밀글 보내기' : '올리기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
