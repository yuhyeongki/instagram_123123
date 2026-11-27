import React from 'react';

interface AvatarProps {
  name: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  hasRing?: boolean;
  isTeacher?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  color,
  size = 'md',
  hasRing = false,
  isTeacher = false,
}) => {
  const initial = (name || '?').trim().slice(0, 1);

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-lg'
        : 'w-10 h-10 text-sm';

  const ringClass = hasRing
    ? 'p-[2px] bg-gradient-to-tr from-blue-600 via-sky-500 to-cyan-400 rounded-full'
    : '';

  return (
    <div className={`inline-flex shrink-0 items-center justify-center ${ringClass}`}>
      <div
        className={`${sizeClass} rounded-full flex items-center justify-center font-semibold text-white select-none ${
          hasRing ? 'ring-2 ring-white' : ''
        }`}
        style={{ backgroundColor: color || '#2563EB' }}
        aria-hidden="true"
      >
        {isTeacher && size !== 'sm' ? '선' : initial}
      </div>
    </div>
  );
};
