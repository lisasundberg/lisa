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
	// Forget the position once the mouse leaves the window, so nothing reacts to where it used to be.
	document.documentElement.addEventListener('pointerleave', () => (last = null));
}

/** Last known mouse or pen position in viewport coordinates, or null when it isn't over the page. */
export function lastPointer(): PointerPosition | null {
	return last;
}

/**
 * The element under the resting pointer, matching `selector`. Scrolling moves content under a
 * still mouse, and browsers fire mouseenter/mouseleave for that late (Chrome) or not at all
 * (Safari), so hover state that must follow scrolling has to look it up itself.
 */
export function elementUnderPointer<T extends Element = HTMLElement>(selector: string): T | null {
	if (!last) return null;
	return document.elementFromPoint(last.clientX, last.clientY)?.closest<T>(selector) ?? null;
}
