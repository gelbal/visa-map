// ABOUTME: Tells which story step the reader is on, by watching which one crosses a line on the screen.
// ABOUTME: Steps touch each other, so exactly one crosses the line however fast the reader scrolls.
import type { Attachment } from 'svelte/attachments';

/**
 * A part of the page belongs to the step in its `data-step`, or to the one with its own id. Reports null when the reader
 * leaves the last one. The stylesheet sets the height of the line as `--reading-line`, in percent from the top.
 */
export function observeSteps(onchange: (id: string | null) => void): Attachment<HTMLElement> {
  return (page) => {
    const parts = [...page.querySelectorAll<HTMLElement>('[data-step]')];
    let current: HTMLElement | undefined;
    let observer = observe();
    let width = innerWidth;
    let isUpright = innerHeight > innerWidth;

    function readingLine(): number {
      return parseFloat(getComputedStyle(page).getPropertyValue('--reading-line'));
    }

    function observe(): IntersectionObserver {
      const line = readingLine();
      const watching = new IntersectionObserver(follow, { rootMargin: `-${line}% 0px -${100 - line}% 0px` });
      for (const part of parts) watching.observe(part);
      return watching;
    }

    function follow(entries: IntersectionObserverEntry[]) {
      const entered = entries.findLast(({ isIntersecting }) => isIntersecting)?.target as HTMLElement | undefined;
      const hasLeft = entries.some(({ target, isIntersecting }) => target === current && !isIntersecting);
      if (!entered && !hasLeft) return;
      current = entered;
      onchange(entered ? entered.dataset.step || entered.id : null);
    }

    /**
     * Another width changes the height of all text above, so the reader is brought back to their step.
     * After turning a phone few lines fit on the screen, so they come back to its start.
     */
    function keepPlace() {
      if (innerWidth === width) return;
      width = innerWidth;
      const isTurned = isUpright !== innerHeight > innerWidth;
      isUpright = innerHeight > innerWidth;
      if (current) {
        const { top, bottom } = current.getBoundingClientRect();
        const line = (innerHeight * readingLine()) / 100;
        if (isTurned || top > line || bottom <= line) current.scrollIntoView();
      }
      observer.disconnect();
      observer = observe();
    }

    addEventListener('resize', keepPlace);
    return () => {
      removeEventListener('resize', keepPlace);
      observer.disconnect();
    };
  };
}
