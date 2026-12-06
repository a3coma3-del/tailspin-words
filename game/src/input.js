// Keyboard and pointer input, with no game rules in it: keys become typed letters, bird choices
// and named actions, the pointer becomes a position and a click, and main.js decides what either
// means. Every event is queued, so a press between two frames is never lost and never counted twice.

const LETTERS = /^[a-zA-Z]$/;
const CHOICES = /^[1-3]$/;

export function createInput(canvas) {
  const queue = [];
  const pointer = { x: 0, y: 0, down: false, inside: false };

  window.addEventListener('keydown', (event) => {
    // Leave browser shortcuts and text fields elsewhere on the page alone.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Enter') {
      queue.push({ type: 'submit' });
    } else if (event.key === 'Backspace') {
      queue.push({ type: 'erase' });
    } else if (event.key === 'Escape') {
      queue.push({ type: 'menu' });
    } else if (event.key === 'Tab') {
      queue.push({ type: 'tab' });
    } else if (CHOICES.test(event.key)) {
      queue.push({ type: 'choice', choice: event.key });
    } else if (LETTERS.test(event.key)) {
      queue.push({ type: 'letter', letter: event.key.toLowerCase() });
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.down = true;
    pointer.inside = true;
    queue.push({ type: 'down', x: pointer.x, y: pointer.y, button: event.button });
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  // A pointer released outside the canvas still lets go.
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    pointer,
    /** Everything that happened since the last call, in order. */
    take() {
      return queue.splice(0, queue.length);
    },
  };
}
