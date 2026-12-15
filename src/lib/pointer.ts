import { browser } from '$app/environment';

export interface PointerPosition {
	clientX: number;
	clientY: number;
}

// Kept at module level so it survives navigations: a page that mounts under a resting mouse
// can still tell where the pointer is before it moves again.
let last: PointerPosition | null = null;

if (browser) {
	const track = (event: PointerEvent) => {
		if (event.pointerType === 'touch') return;
		last = { clientX: event.clientX, clientY: event.clientY };
	};

	window.addEventListener('pointermove', track, { passive: true });
	window.addEventListener('pointerdown', track, { passive: true });
}

/** Last known mouse or pen position in viewport coordinates, or null before the first move. */
export function lastPointer(): PointerPosition | null {
	return last;
}
