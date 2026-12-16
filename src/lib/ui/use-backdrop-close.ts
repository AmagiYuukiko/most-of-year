'use client';

import { useRef } from 'react';

/**
 * 仅当按下（pointerdown）和完成点击（click）都直接发生在遮罩背景本身时才关闭弹窗，
 * 避免在编辑区内按住鼠标左键框选文字并拖出弹窗外松手时误关闭编辑区。
 */
export function useBackdropClose(onClose: () => void) {
  const startedOnBackdropRef = useRef(false);

  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      startedOnBackdropRef.current = e.target === e.currentTarget;
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      const shouldClose =
        startedOnBackdropRef.current && e.target === e.currentTarget;
      startedOnBackdropRef.current = false;
      if (shouldClose) {
        onClose();
      }
    },
  };
}
