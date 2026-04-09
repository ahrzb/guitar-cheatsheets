import type { ReactNode } from 'react';

type FretboardHorizontalScrollProps = {
  children: ReactNode;
};

/**
 * Horizontal strip for a wide SVG neck. `basis-full` starts a new flex row when the
 * parent uses flex-wrap so the scrollport gets a full-width column on small screens.
 */
export default function FretboardHorizontalScroll({ children }: FretboardHorizontalScrollProps) {
  return (
    <div className="w-full min-w-0 max-w-full shrink-0 basis-full">
      <div className="max-w-full min-w-0 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-lg border border-stone-300 bg-amber-50 touch-pan-x [-webkit-overflow-scrolling:touch] dark:border-stone-600 dark:bg-gray-900/60">
        {children}
      </div>
    </div>
  );
}
