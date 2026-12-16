<script lang="ts">
	import { gsap } from 'gsap';

	import Button from '$lib/components/Button.svelte';
	import Arrow from '$lib/components/Arrow.svelte';
	import { pointerFollow } from '$lib/actions/pointerFollow';
	import { elementUnderPointer, type PointerPosition } from '$lib/pointer';
	import { workCases as cases } from '$lib/data/work-cases';

	let activeIndex: number | null = $state(null);
	let imagesEl: HTMLElement;

	function handleMouseEnter(index: number) {
		activeIndex = index;
	}

	function handleMouseLeave() {
		activeIndex = null;
	}

	// Keyboard focus has no pointer to follow, so the image is centred on the focused link instead.
	// A mouse click also focuses the link, but then the image should stay with the pointer.
	function handleFocus(event: FocusEvent, index: number) {
		const link = event.currentTarget as HTMLElement;
		if (!link.matches(':focus-visible')) return;

		const rect = link.getBoundingClientRect();
		gsap.set(imagesEl, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
		activeIndex = index;
	}

	// Keep the hovered case in step with what scrolls under a resting mouse
	$effect(() => {
		const sync = () => {
			if (document.activeElement?.matches('[data-work-item]:focus-visible')) return;

			const item = elementUnderPointer('[data-work-item]');
			activeIndex = item ? Number(item.dataset.workItem) : null;
		};

		window.addEventListener('scroll', sync, { passive: true });
		return () => window.removeEventListener('scroll', sync);
	});

	function computeImagesFollow(pointer: PointerPosition) {
		return { x: pointer.clientX, y: pointer.clientY };
	}
</script>

<section class="work" class:hovered={activeIndex !== null}>
	<div
		class="images"
		bind:this={imagesEl}
		data-work-images
		use:pointerFollow={{
			zone: 'parent',
			duration: 0.55,
			ease: 'power2.out',
			compute: computeImagesFollow
		}}
	>
		{#each cases as { src, title }, i}
			<enhanced:img
				{src}
				alt={title}
				style="--index: {i}; --total: {cases.length}"
				class="image image-{i}"
				class:active={activeIndex === i}
				data-work-image={i}
			/>
		{/each}
	</div>

	<div class="content">
		<h3 class="title label">Selected work</h3>

		<ul class="cases">
			{#each cases as { title, slug }, i}
				<div class="work-item">
					<a
						class="link -plain"
						href={`/work/${slug}`}
						class:active={activeIndex === i}
						onmouseenter={() => handleMouseEnter(i)}
						onmouseleave={handleMouseLeave}
						onfocus={(event) => handleFocus(event, i)}
						onblur={handleMouseLeave}
						data-work-item={i}
					>
						{title}
					</a>
				</div>
			{/each}
		</ul>
	</div>
	<div class="cta">
		<Button href="/work">
			See all work
			{#snippet iconRight()}
				<Arrow right />
			{/snippet}
		</Button>
	</div>
</section>

<style>
	.work {
		grid-column: main;
		display: grid;
		grid-template-rows: min-content max-content min-content;
		grid-template-areas:
			'preamble'
			'cases'
			'button';
		gap: var(--content-margin);
		min-height: 100dvh;
	}

	.content {
		grid-row: 1 / -1;
		grid-column: 1 / -1;
		display: grid;
		grid-template-rows: subgrid;
	}

	.cases {
		grid-area: cases;
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.title {
		grid-area: preamble;
		grid-column: 1 / -1;
		text-align: center;

		@media (hover: hover) {
			.hovered & {
				z-index: -2;
			}
		}
	}

	.work-item {
		display: flex;
		align-items: center;
		gap: 0.35em;
		font-family: var(--font-display);
		font-size: var(--font-size-display-large);
		color: var(--theme-color-bg);
		mix-blend-mode: difference;

		@media (hover: hover) {
			.link {
				translate: 0 0;
				transition: translate 0.65s var(--ease-out-expo);
				&:hover,
				&:focus-within {
					translate: 0.1em 0;
				}
			}
		}
	}

	.label-wrapper {
		display: flex;
		flex-grow: 0;
	}

	.images {
		display: none;

		:global(picture) {
			grid-area: image;
		}

		@media (hover: hover) {
			display: grid;
			grid-template-areas: 'image';
			position: fixed;
			top: 0;
			left: 0;
			translate: -50% -50%;
			width: min(50%, 36rem);
			pointer-events: none;
			z-index: -1;
		}
	}

	.image {
		aspect-ratio: 4 / 3;
		object-fit: cover;
		object-position: center;
		filter: brightness(0.75);

		opacity: 0;
		transition: opacity 0.5s ease-in-out;

		&.active {
			opacity: 1;
		}
	}

	.cta {
		grid-area: button;
		grid-column: 1 / -1;
		place-self: center;

		@media (hover: hover) {
			.hovered & {
				z-index: -2;
			}
		}
	}
</style>
