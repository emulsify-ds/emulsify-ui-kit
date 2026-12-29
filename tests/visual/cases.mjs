/** @file Both sides use the current branch's case list and browser settings. */
import { createHash } from 'node:crypto';
import { fullPageStories } from '../../scripts/full-page-examples.mjs';
import { componentPreviews } from '../../scripts/storybook-cases.mjs';

export function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

const profiles = [
  'air-light-1280',
  'classic-light-1280',
  'none-light-1280',
  'air-dark-1280',
  'classic-dark-1280',
  'air-light-390',
];

export function pictures(index) {
  const stories = Object.values(index.entries).filter(
    ({ type }) => type === 'story',
  );
  const previews = [
    ...stories.map(({ id }) => ({ id })),
    ...componentPreviews.filter(({ id }) => index.entries[id]),
  ];
  return previews.flatMap((preview) => {
    const defaults = fullPageStories.includes(preview.id)
      ? profiles.slice(0, 3)
      : profiles;
    return (preview.profiles ?? defaults).map((profile) => {
      const [skin, variation, size] = profile.split('-');
      const width = Number(size);
      const { id, label = preview.args || 'Default' } = preview;
      const title = [id, label, skin, variation, width + 'px'].join(' · ');
      return {
        ...preview,
        label,
        skin,
        variation,
        width,
        title,
        file: hash(title) + '.png',
      };
    });
  });
}

/** Distribute slow pages and their variants across runners. */
export function select(head, base, grep, shard) {
  const match = new RegExp(grep || '', 'i');
  const [, part, count] =
    /^([1-9]\d*)\/([1-9]\d*)$/u.exec(shard || '1/1') ?? [];
  if (!part || Number(part) > Number(count)) throw new Error('Use --shard i/n');
  const shots = pictures(head);
  if (base) {
    for (const shot of shots) {
      if (!base.entries[shot.id]) shot.status = 'new';
    }
    for (const shot of pictures(base)) {
      if (!head.entries[shot.id]) shots.push({ ...shot, status: 'removed' });
    }
  }
  return shots
    .filter(({ title }) => match.test(title))
    .filter((_, i) => i % Number(count) === Number(part) - 1);
}
