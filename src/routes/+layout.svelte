<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate, onNavigate, afterNavigate } from '$app/navigation';

	import { gsap } from 'gsap';
	import ScrollTrigger from 'gsap/ScrollTrigger';
	import { Body } from 'svelte-body';
	import Lenis from 'lenis';
	import 'lenis/dist/lenis.css';

	import { currentTheme, INVERTED_CLASSNAME } from '$lib/stores/theme';
	import { pageReady, pageRevealFinished } from '$lib/stores/app';

	import Meta from '$lib/components/Meta.svelte';
	import Nav from '$lib/components/Nav.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import MouseGlow from '$lib/components/MouseGlow.svelte';

	import '$lib/styles/index.css';

	interface Props {
		children?: import('svelte').Snippet;
		data: {
			pathname: string;
		};
	}

	let { children, data }: Props = $props();

	let currentPage = $derived(
		`${data.pathname === '/' ? 'home' : data.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '-')}`
	);

	let lenis: Lenis;

	// Where each page was scrolled to when it was left, for back/forward. SvelteKit restores this
	// too, but the browser clamps it when the page isn't full height yet at that moment.
	const savedScroll = new Map<string, number>();
	let restoreId = 0;

	async function restoreScroll(target: number, id: number) {
		const apply = () => {
			if (id === restoreId && Math.abs(window.scrollY - target) > 1) {
				lenis?.scrollTo(target, { immediate: true, force: true });
			}
		};

		apply();
		const settled = window.scrollY;

		const pending = Array.from(document.querySelectorAll<HTMLImageElement>('main img'))
			.filter((img) => !img.complete)
			.map((img) => img.decode().catch(() => {}));
		if (pending.length === 0) return;

		await Promise.all(pending);

		// Leave it alone if the visitor has scrolled in the meantime
		if (id !== restoreId || window.scrollY !== settled) return;
		ScrollTrigger.refresh();
		apply();
	}

	onMount(() => {
		document.fonts.ready.then(() => {
			pageReady.set(true);
			// Only the home page has a reveal (in Hero) that ends by setting this; other pages are done here.
			if (data.pathname !== '/') pageRevealFinished.set(true);
		});

		lenis = new Lenis();
		gsap.registerPlugin(ScrollTrigger);

		const offScroll = lenis.on('scroll', ScrollTrigger.update);

		const tick = (time: number) => lenis.raf(time * 1000);
		gsap.ticker.add(tick);

		gsap.ticker.lagSmoothing(0);

		const resize = () => lenis.resize();
		ScrollTrigger.addEventListener('refresh', resize);

		// Only runs when the layout itself is torn down, e.g. on hot reload in dev, so a reloaded
		// layout doesn't end up with a second Lenis instance and ticker callback.
		return () => {
			ScrollTrigger.removeEventListener('refresh', resize);
			gsap.ticker.remove(tick);
			offScroll();
			lenis.destroy();
		};
	});

	beforeNavigate(({ from }) => {
		if (from) savedScroll.set(from.url.href, window.scrollY);
	});

	onNavigate((navigation) => {
		// Lenis ignores native scrolls while it is easing, so a glide still running when a link is
		// clicked would drag the new page back towards the old position after SvelteKit resets it.
		// An immediate scroll to where we already are cancels the glide. Not lenis.stop(): that sets
		// overflow: hidden on <html>, which hides the scrollbar and shifts the layout sideways.
		lenis?.scrollTo(window.scrollY, { immediate: true, force: true });

		if (!document.startViewTransition) {
			pageRevealFinished.set(true);
			return;
		}

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;

				pageRevealFinished.set(true);
			});
		});
	});

	afterNavigate(({ type, to }) => {
		// SvelteKit has scrolled by now (top, hash or restored position). Lenis can miss that native
		// scroll right after the scrollTo above, so resync it to the new page and position.
		lenis?.resize();

		if (typeof document !== 'undefined' && document.body.classList.contains(INVERTED_CLASSNAME)) {
			document.body.classList.remove(INVERTED_CLASSNAME);
		}

		const id = ++restoreId;
		const target = type === 'popstate' && to ? savedScroll.get(to.url.href) : undefined;

		requestAnimationFrame(() => {
			ScrollTrigger.refresh();
			if (target !== undefined) restoreScroll(target, id);
		});
	});
</script>

<Body class="{currentPage} {$currentTheme} {$pageRevealFinished ? '' : ' loading'}" />
<Meta />
<header>
	<Nav />
</header>

<main>
	{@render children?.()}
</main>
<Footer />
<MouseGlow />

<style>
	header {
		grid-column: full;
		position: fixed;
		top: 0;
		width: 100%;
		z-index: 8;
		opacity: 1;
		translate: 0;
		transition:
			opacity 0.5s var(--ease-in-out-cubic),
			translate 0.6s var(--ease-in-out-cubic);
		view-transition-name: header;

		:global(.loading) & {
			opacity: 0;
			translate: 0 -0.5em;
		}
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}

	@keyframes fade-out {
		to {
			opacity: 0;
		}
	}

	:root {
		--page-transition-duration: 0.18s;
	}

	:root::view-transition-old(root) {
		animation: var(--page-transition-duration) linear both fade-out;
	}

	:root::view-transition-new(root) {
		animation: var(--page-transition-duration) linear var(--page-transition-duration) both fade-in;
	}

	@media (prefers-reduced-motion) {
		::view-transition-group(*),
		::view-transition-old(*),
		::view-transition-new(*) {
			animation: none !important;
		}
	}

	main {
		padding-top: var(--content-padding-top);

		:global(.home) & {
			padding-top: 0;
		}
	}
</style>
