<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn } from 'storybook/test';
	import Button from './Button.svelte';
	import Arrow from './Arrow.svelte';

	const { Story } = defineMeta({
		title: 'Components/Button',
		component: Button,
		tags: ['autodocs'],
		argTypes: {
			as: { control: 'inline-radio', options: ['a', 'button'] },
			target: { control: 'select', options: [undefined, '_blank', '_self', '_parent', '_top'] },
			href: { control: 'text' },
			class: { control: 'text' },
			children: { control: false },
			iconLeft: { control: false },
			iconRight: { control: false },
			onClick: { control: false }
		},
		args: {
			href: '/work'
		}
	});
</script>

<!-- Plain link, the default (`as="a"`) -->
<Story name="Default">
	{#snippet template(args)}
		<Button {...args}>See all work</Button>
	{/snippet}
</Story>

<!-- As used in Work3 / WorkTouch -->
<Story name="Icon right">
	{#snippet template(args)}
		<Button {...args}>
			See all work
			{#snippet iconRight()}
				<Arrow right />
			{/snippet}
		</Button>
	{/snippet}
</Story>

<Story name="Icon left" args={{ href: '/' }}>
	{#snippet template(args)}
		<Button {...args}>
			{#snippet iconLeft()}
				<Arrow left />
			{/snippet}
			Back
		</Button>
	{/snippet}
</Story>

<!-- As used on the case pages: target="_blank" adds the external arrow -->
<Story
	name="External link"
	args={{ href: 'https://homage.se/', target: '_blank' }}
	play={async ({ canvas }) => {
		const link = canvas.getByRole('link', { name: 'Visit page' });
		await expect(link).toHaveAttribute('target', '_blank');
		await expect(link).toHaveAttribute('rel', 'noreferrer');
	}}
>
	{#snippet template(args)}
		<Button {...args}>Visit page</Button>
	{/snippet}
</Story>

<!-- `as="button"` renders a <button> and ignores href, target and icons -->
<Story
	name="As button"
	args={{ as: 'button', href: undefined, onClick: fn() }}
	play={async ({ args, canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Click me' }));
		await expect(args.onClick).toHaveBeenCalled();
	}}
>
	{#snippet template(args)}
		<Button {...args}>Click me</Button>
	{/snippet}
</Story>
