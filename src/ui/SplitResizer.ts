export function attachHorizontalResizer(
  resizerEl: HTMLElement,
  targetPanel: HTMLElement,
  side: 'left' | 'right',
  minWidth = 150,
  maxWidth = 560
): void {
  resizerEl.addEventListener('mousedown', (e) => {
    e.preventDefault();
    resizerEl.classList.add('dragging');
    const startX = e.clientX;
    const startWidth = targetPanel.getBoundingClientRect().width;

    const onMove = (moveEvt: MouseEvent) => {
      const delta = moveEvt.clientX - startX;
      const nextWidth = side === 'left' ? startWidth + delta : startWidth - delta;
      const clamped = Math.max(minWidth, Math.min(maxWidth, nextWidth));
      targetPanel.style.width = `${clamped}px`;
    };

    const onUp = () => {
      resizerEl.classList.remove('dragging');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });
}
