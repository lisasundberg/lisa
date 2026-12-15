import { gsap } from 'gsap';
import { get } from 'svelte/store';
import type { Action } from 'svelte/action';

import { prefersReducedMotion } from '$lib/stores/motion';
import { lastPointer, type PointerPosition } from '$lib/pointer';

export interface PointerFollowOptions {
	/**
	 * Element that listens for pointer movement. Pass 'window' to track the whole viewport, or
	 * 'parent' for the node's parent element. Defaults to the animated node.
	 *
	 * Prefer 'parent' over passing a `bind:this` element from the same component: actions run
	 * before `bind:this` is assigned, so that element would still be undefined here.
	 */
	zone?: HTMLElement | 'window' | 'parent';
	/** Compute the tween target from the pointer position and the zone's bounding rect (undefined when zone is 'window'). */
	compute: (pointer: PointerPosition, rect: DOMRect | undefined) => { x: number; y: number };
	duration?: number;
	ease?: string;
	/** Ease x/y back to 0 when the pointer leaves the zone. */
	resetOnLeave?: boolean;
	/** Skip attaching any listeners, e.g. when another mechanism drives the node. */
	disabled?: boolean;
}

// Positioning math is left to `compute` so callers can do cursor-attached, offset-cursor, or clamped-parallax follow with the same mechanics.
export const pointerFollow: Action<HTMLElement, PointerFollowOptions> = (node, options) => {
	if (options.disabled || get(prefersReducedMotion)) return;

	const zone =
		options.zone === 'window'
			? window
			: options.zone === 'parent'
				? (node.parentElement ?? node)
				: (options.zone ?? node);
	const tweenVars = { duration: options.duration ?? 0.6, ease: options.ease ?? 'power3' };
	const xTo = gsap.quickTo(node, 'x', tweenVars);
	const yTo = gsap.quickTo(node, 'y', tweenVars);

	const getRect = () => (zone instanceof HTMLElement ? zone.getBoundingClientRect() : undefined);

	// Whether the node has been put under the pointer since it last entered the zone. Until then
	// it is snapped rather than tweened, so it never visibly travels in from its last (or default)
	// position across the screen. A window zone starts placed: its default spot is deliberate.
	let placed = zone === window;

	const place = (pointer: PointerPosition) => {
		gsap.set(node, options.compute(pointer, getRect()));
		placed = true;
	};

	// The pointer can enter or leave the zone without pointer events: it may already rest inside
	// when the node mounts (e.g. after navigating back), or the page can scroll the zone under it.
	const syncPlacement = () => {
		const pointer = lastPointer();
		const rect = getRect();
		if (!pointer || !rect) return;

		const inside =
			pointer.clientX >= rect.left &&
			pointer.clientX <= rect.right &&
			pointer.clientY >= rect.top &&
			pointer.clientY <= rect.bottom;

		if (!inside) placed = false;
		else if (!placed) place(pointer);
	};

	if (!placed) syncPlacement();

	const handlePointerMove = (event: Event) => {
		if (!placed) {
			place(event as PointerEvent);
			return;
		}

		const { x, y } = options.compute(event as PointerEvent, getRect());
		xTo(x);
		yTo(y);
	};

	const handlePointerEnter = (event: Event) => place(event as PointerEvent);

	const handlePointerLeave = () => {
		if (zone !== window) placed = false;

		if (options.resetOnLeave) {
			xTo(0);
			yTo(0);
		}
	};

	zone.addEventListener('pointerenter', handlePointerEnter);
	zone.addEventListener('pointermove', handlePointerMove);
	zone.addEventListener('pointerleave', handlePointerLeave);
	if (zone !== window) window.addEventListener('scroll', syncPlacement, { passive: true });

	return {
		destroy() {
			zone.removeEventListener('pointerenter', handlePointerEnter);
			zone.removeEventListener('pointermove', handlePointerMove);
			zone.removeEventListener('pointerleave', handlePointerLeave);
			window.removeEventListener('scroll', syncPlacement);
		}
	};
};
