import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { ClassUser } from '../types';

interface ProfileEditModalProps {
  user: ClassUser;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    studentNumber: number | null;
    bio: string;
    avatarColor: string;
  }) => Promise<void>;
}

const AVATAR_COLORS = [
  '#1D4ED8',
  '#0284C7',
  '#0369A1',
  '#2563EB',
  '#0EA5E9',
  '#1E40AF',
];

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  user,
  onClose,
  onSave,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [studentNumber, setStudentNumber] = useState(
    user.studentNumber ? String(user.studentNumber) : ''
  );
  const [bio, setBio] = useState(user.bio || '');
  const [avatarColor, setAvatarColor] = useState(user.avatarColor || '#2563EB');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setErrorMsg('이름을 입력해 주세요.');
      return;
    }

    const parsedNum = studentNumber.trim() ? Number(studentNumber.trim()) : null;
    if (
      parsedNum !== null &&
      (!Number.isInteger(parsedNum) || parsedNum < 1 || parsedNum > 99)
    ) {
      setErrorMsg('출석 번호는 1부터 99 사이의 숫자로 입력해 주세요.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave({
        displayName: displayName.trim(),
        studentNumber: parsedNum,
        bio: bio.trim(),
        avatarColor,
      });
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : '프로필을 저장하지 못했습니다.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-blue-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-blue-100">
          <h2
            id="profile-modal-title"
            className="font-display text-lg font-bold text-slate-900"
          >
            내 학급 프로필 설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-blue-50"
            aria-label="창 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold text-slate-700"
            >
              학급 이름
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={30}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="예: 김민준 또는 김하늘 선생님"
            />
          </div>

          {user.role === 'student' && (
            <div className="space-y-1.5">
              <label
                htmlFor="profile-number"
                className="block text-xs font-semibold text-slate-700"
              >
                출석 번호 (선택)
              </label>
              <input
                id="profile-number"
                type="number"
                min={1}
                max={99}
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="1 ~ 99"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="profile-bio"
              className="block text-xs font-semibold text-slate-700"
            >
              한 줄 소개
            </label>
            <input
              id="profile-bio"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={120}
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="좋아하는 것이나 오늘의 다짐을 적어보세요"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              프로필 파란빛 색상
            </span>
            <div className="flex items-center gap-2.5">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  className={`w-9 h-9 rounded-full transition-transform ${
                    avatarColor === color
                      ? 'ring-2 ring-offset-2 ring-blue-600 scale-105'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`색상 ${color} 선택`}
                />
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? '저장 중...' : '저장하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
