import { useEffect } from 'react';

/** 문제를 푸는 동안 body에 'playing' 표시 → 폰 하단 탭을 숨겨 한 화면에 들어가게 */
export function usePlaying(active: boolean) {
  useEffect(() => {
    if (!active) return;
    document.body.classList.add('playing');
    return () => document.body.classList.remove('playing');
  }, [active]);
}
