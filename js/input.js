export class Input {
  constructor(canvas) {
    this.k = {}; this.tap = {}; this.on = {}; this.drag = null; this.dx = this.dy = 0; const norm = e => { let k = e.key.toLowerCase(); if (e.code === 'Space') k = ' '; if (e.code.startsWith('Shift')) k = 'shift'; return k; };
    addEventListener('keydown', e => { const k = norm(e); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'backspace'].includes(k) || (k === 'enter')) e.preventDefault(); if (!this.k[k] && !e.repeat) this.onkey?.(k, e); this.k[k] = this.tap[k] = true; });
    addEventListener('keyup', e => { const k = norm(e); this.k[k] = false; if (e.code.startsWith('Key')) this.k[e.code[3].toLowerCase()] = false; this.onup?.(k); }); addEventListener('blur', () => { this.k = {}; this.drag = null; this.onblur?.(); });
    canvas.style.touchAction = 'none'; canvas.addEventListener('pointerdown', e => { if (e.button !== 0 && e.button !== 2) return; this.drag = [e.clientX, e.clientY]; this.onpointer?.(); }); addEventListener('pointermove', e => { if (!this.drag) return; this.dx += e.clientX - this.drag[0]; this.dy += e.clientY - this.drag[1]; this.drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { this.drag = null; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  is(...a) { return a.some(x => this.k[x] || this.tap[x]); }        // a tap shorter than one frame still counts
}
