'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { resetAllLocalStorage } from '@/lib/storage/db';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || '页面渲染出现意外错误',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info);
  }

  handleReset = async () => {
    await resetAllLocalStorage();
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F1E5] text-[#2A2018] p-6">
        <div className="max-w-md w-full rounded-3xl border border-[#E5D8C5] bg-[#FFFDF8] p-7 text-center shadow-lg space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F9E6DE] text-[#C65336] font-editorial text-xl font-bold">
            最
          </div>
          <h1 className="font-editorial text-xl font-bold">特刊排版遇到一点小意外</h1>
          <p className="text-xs text-[#786656] leading-relaxed">
            {this.state.errorMessage}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 rounded-full border border-[#E5D8C5] px-4 py-2.5 text-xs font-semibold"
            >
              刷新重试
            </button>
            <button
              type="button"
              onClick={() => void this.handleReset()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#C65336] px-4 py-2.5 text-xs font-semibold text-[#FFFDF8]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置本地数据恢复
            </button>
          </div>
        </div>
      </div>
    );
  }
}
