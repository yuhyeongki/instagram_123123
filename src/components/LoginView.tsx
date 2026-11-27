import React, { useState } from 'react';
import { Camera, Lock, ShieldCheck } from 'lucide-react';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSignIn, error }) => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-white rounded-3xl border border-blue-200/90 shadow-xl shadow-blue-950/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Visual Classroom Showcase */}
        <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-[520px] bg-blue-900">
          <img
            src="/src/assets/images/class_banner_blue_1795761869373.jpg"
            alt="햇살이 비치는 우리 반 교실 풍경"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-blue-950/85 via-blue-950/35 to-blue-900/10 flex flex-col justify-end p-6 sm:p-8 text-white">
            <p className="text-xs font-medium text-sky-200 tracking-wide">
              우리 반 전용 사진 · 이야기 공간
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1.5 text-balance">
              파란반 클래스그램에 오신 것을 환영합니다
            </h1>
            <p className="text-sm text-blue-100 mt-2 max-w-md leading-relaxed">
              수업 시간의 반짝이는 순간을 사진과 글로 나누고, 선생님께만 전하고 싶은 이야기는 비밀글로 안전하게 보내보세요.
            </p>
          </div>
        </div>

        {/* Sign-in Column */}
        <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between bg-white">
          <div className="space-y-6">
            <div>
              <span className="font-display text-xl font-extrabold text-blue-700 tracking-tight">
                파란반 클래스그램
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-3 text-balance">
                학급 계정으로 입장하기
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Google 계정으로 로그인하면 우리 반 피드를 보고 게시물을 작성할 수 있습니다.
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 text-blue-600">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    사진과 글 업로드
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    활동 사진, 독서 기록, 친구 칭찬 글을 인스타그램처럼 올려요.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-600">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    선생님께만 비밀글
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    고민이나 건의사항은 작성한 학생과 담임선생님만 볼 수 있어요.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0 text-sky-700">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    교사 게시물 관리
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    선생님은 공지 고정, 게시물 숨김·삭제, 비밀글 답글을 관리해요.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 space-y-3">
            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm shadow-blue-600/20 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {loading ? '로그인 창 여는 중...' : 'Google 계정으로 로그인'}
            </button>

            <p className="text-xs text-slate-400 text-center">
              처음 로그인한 학생은 입장 후 학급 이름과 번호를 설정할 수 있습니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
