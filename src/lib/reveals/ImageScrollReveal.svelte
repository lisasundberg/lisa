<script lang="ts" module>
	// Shared by all instances: reveals start in the order they were triggered.
	let queue: Promise<unknown> = Promise.resolve();
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { gsap } from 'gsap';
	import ScrollTrigger from 'gsap/ScrollTrigger';

	import { prefersReducedMotion } from '$lib/stores/motion';

	interface Props {
		children?: import('svelte').Snippet;
		delay?: number;
	}

	const { children, delay }: Props = $props();
	let container: HTMLElement;
	let inner: HTMLElement;

	// The images stay transparent until they have loaded (see Image.svelte), so a reveal that
	// starts first only uncovers an empty box. Wait for the image, but not forever.
	const MAX_IMAGE_WAIT = 1500;

	// Clipped fully shut, the image counts as invisible, so loading="lazy" would only fetch it once
	// the reveal starts to open. Switching to eager starts the fetch right away.
	function startLoading() {
		const img = container.querySelector('img');
		if (img?.loading === 'lazy') img.loading = 'eager';
	}

	function imageReady(): Promise<void> {
		const img = container.querySelector('img');
		// Hidden by CSS (e.g. the mobile-only featured image): no need to wait for it
		if (!img || img.getClientRects().length === 0) return Promise.resolve();
		if (img.complete && img.naturalWidth > 0) return Promise.resolve();

		startLoading();

		return new Promise((resolve) => {
			const done = () => resolve();
			img.addEventListener('load', done, { once: true });
			img.addEventListener('error', done, { once: true });
			setTimeout(done, MAX_IMAGE_WAIT);
		});
	}

	onMount(() => {
		if ($prefersReducedMotion) return;

		gsap.registerPlugin(ScrollTrigger);

		let destroyed = false;

		// Paused: fromTo/from still apply the hidden start state right away
		const tl = gsap.timeline({ paused: true });

		tl.fromTo(
			container,
			{ clipPath: 'inset(0% 0% 100%)' },
			{
				clipPath: 'inset(0% 0% 0%)',
				duration: 0.75,
				ease: 'power4.out',
				delay: delay || 0
			}
		).from(
			inner,
			{
				scale: 1.15,
				duration: 1.4,
				ease: 'power4.out'
			},
			'<'
		);

		// Start loading about a screen ahead, so the image is usually there when the reveal starts
		const preload = ScrollTrigger.create({
			trigger: container,
			start: () => `top bottom+=${window.innerHeight}`,
			once: true,
			onEnter: startLoading
		});

		const trigger = ScrollTrigger.create({
			trigger: container,
			start: 'top bottom-=25%',
			end: 'top center',
			once: true,
			onEnter: () => {
				// Wait for every earlier reveal's image too, so a slow image isn't overtaken
				const turn = Promise.all([queue, imageReady()]);
				queue = turn;
				turn.then(() => {
					if (!destroyed) tl.play();
				});
			}
		});

		return () => {
			destroyed = true;
			preload.kill();
			trigger.kill();
			tl.kill();
		};
	});
</script>

<div bind:this={container} class="image-reveal">
	<div bind:this={inner} class="inner">
		{@render children?.()}
	</div>
</div>
