import { useEffect } from 'react';
import { Direction } from '../types';

export function useTVRemote(onAction: (dir: Direction) => void) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      let handled = true;
      switch (e.key) {
        case 'ArrowUp':
          onAction('up');
          break;
        case 'ArrowDown':
          onAction('down');
          break;
        case 'ArrowLeft':
          onAction('left');
          break;
        case 'ArrowRight':
          onAction('right');
          break;
        case 'Enter':
          onAction('select');
          break;
        case 'Escape':
        case 'Backspace':
          onAction('back');
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [onAction]);
}
