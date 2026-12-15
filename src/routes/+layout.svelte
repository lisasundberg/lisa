<script lang="ts">
	import { onMount } from 'svelte';
	import { onNavigate, afterNavigate } from '$app/navigation';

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

	onMount(() => {
		document.fonts.ready.then(() => pageReady.set(true));

		lenis = new Lenis();
		gsap.registerPlugin(ScrollTrigger);

		lenis.on('scroll', ScrollTrigger.update);

		gsap.ticker.add((time: number) => {
			lenis.raf(time * 1000);
		});

		gsap.ticker.lagSmoothing(0);

		ScrollTrigger.addEventListener('refresh', () => lenis.resize());
	});

	onNavigate((navigation) => {
		// Lenis ignores native scrolls while it is easing, so a glide still running when a link is
		// clicked would drag the new page back towards the old position after SvelteKit resets it.
		lenis?.stop();

		if (!document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;

				pageRevealFinished.set(true);
			});
		});
	});

	afterNavigate(() => {
		// SvelteKit has scrolled by now (top, hash or restored position); start() resyncs Lenis to it.
		lenis?.start();

		if (typeof document !== 'undefined' && document.body.classList.contains(INVERTED_CLASSNAME)) {
			document.body.classList.remove(INVERTED_CLASSNAME);
		}

		requestAnimationFrame(() => ScrollTrigger.refresh());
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

		:global(.loading) {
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
