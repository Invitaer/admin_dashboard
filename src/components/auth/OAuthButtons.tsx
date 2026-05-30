'use client';
import { initiateOAuth } from '@/lib/api';

interface OAuthButtonsProps {
  mode?: 'login' | 'register';
}

export function OAuthButtons({ mode = 'login' }: OAuthButtonsProps) {
  const label = mode === 'login' ? 'Sign in' : 'Sign up';
  return (
    <div className="flex flex-col gap-2 w-full">
      <button
        type="button"
        onClick={() => initiateOAuth('google')}
        className="flex items-center justify-center gap-2 w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        {label} with Google
      </button>
      <button
        type="button"
        onClick={() => initiateOAuth('facebook')}
        className="flex items-center justify-center gap-2 w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        {label} with Facebook
      </button>
    </div>
  );
}
