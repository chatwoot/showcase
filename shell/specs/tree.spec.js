import { describe, expect, it } from 'vitest';
import {
  ancestorKeys,
  buildSections,
  matchText,
  pathSegments,
  searchRows,
  splitByRanges,
  storiesInOrder,
  treeRows,
} from '../tree.js';

const story = (id, title, variants = ['Default'], group = null) => ({
  id,
  title,
  group,
  variants: variants.map(name => ({ id: name.toLowerCase(), title: name })),
});

const STORIES = [
  story('components-button', 'Components/Button', ['Basic', 'Loading']),
  story('components-forms-input', 'Components/Forms/Input'),
  story('components-forms-select', 'Components/Forms/Select'),
  story('welcome', 'Welcome', ['Default'], 'top'),
];

const GROUPS = [
  { id: 'top', title: '' },
  { id: 'components', title: 'Components' },
];

const IDLE = { storyId: null };

describe('matchText', () => {
  it('prefers a direct match and reports where it is', () => {
    expect(matchText('Components / Button', 'button')).toMatchObject({
      ranges: [[13, 19]],
    });
  });

  it('falls back to letters in order', () => {
    const direct = matchText('Button', 'but');
    const loose = matchText('Button', 'btn');
    expect(loose.ranges).toEqual([
      [0, 1],
      [2, 3],
      [5, 6],
    ]);
    expect(direct.score).toBeGreaterThan(loose.score);
  });

  it('returns nothing when letters are missing', () => {
    expect(matchText('Button', 'xyz')).toBeNull();
  });
});

describe('splitByRanges', () => {
  it('marks the matched parts of a label', () => {
    expect(splitByRanges('Button', [[0, 3]])).toEqual([
      { text: 'But', hit: true },
      { text: 'ton', hit: false },
    ]);
  });
});

describe('buildSections', () => {
  it('nests stories by title path under their group', () => {
    const grouped = STORIES.map(item => ({
      ...item,
      group: item.group ?? 'components',
    }));
    const sections = buildSections(grouped, GROUPS);

    expect(sections.map(section => section.title)).toEqual(['', 'Components']);
    expect(sections[1].nodes.map(node => [node.kind, node.label])).toEqual([
      ['story', 'Button'],
      ['folder', 'Forms'],
    ]);
  });

  it('keeps ungrouped stories in a leading untitled section', () => {
    const sections = buildSections(STORIES, []);
    expect(sections).toHaveLength(1);
    expect(storiesInOrder(sections).map(item => item.id)).toEqual([
      'components-button',
      'components-forms-input',
      'components-forms-select',
      'welcome',
    ]);
  });

  it('shows a folder with a single story as that story', () => {
    const [section] = buildSections(
      [
        story('avatar', 'Avatar/Avatar'),
        story('checkout-img', 'Checkout/Animating/AnimatingImg'),
        story('checkout-card', 'Checkout/Card'),
      ],
      []
    );

    expect(section.nodes.map(node => [node.kind, node.label])).toEqual([
      ['story', 'Avatar'],
      ['folder', 'Checkout'],
    ]);
    expect(section.nodes[1].children.map(node => node.label)).toEqual([
      'AnimatingImg',
      'Card',
    ]);
  });
});

describe('treeRows', () => {
  const sections = buildSections(STORIES, []);

  it('shows folders open until they are closed', () => {
    const open = treeRows(sections, {
      closed: [],
      openSection: null,
      active: IDLE,
    });
    const closed = treeRows(sections, {
      closed: ['/Components'],
      openSection: null,
      active: IDLE,
    });

    expect(open.map(row => [row.kind, row.label, row.depth])).toEqual([
      ['folder', 'Components', 0],
      ['story', 'Button', 1],
      ['folder', 'Forms', 1],
      ['story', 'Input', 2],
      ['story', 'Select', 2],
      ['story', 'Welcome', 0],
    ]);
    expect(closed.map(row => [row.kind, row.label, row.count])).toEqual([
      ['folder', 'Components', 3],
      ['story', 'Welcome', undefined],
    ]);
  });

  it('lists stories without their variants and marks the open one', () => {
    const rows = treeRows(sections, {
      closed: ['/Components/Forms'],
      openSection: null,
      active: { storyId: 'components-button' },
    });

    expect(rows.map(row => [row.kind, row.label, Boolean(row.active)])).toEqual(
      [
        ['folder', 'Components', false],
        ['story', 'Button', true],
        ['folder', 'Forms', false],
        ['story', 'Welcome', false],
      ]
    );
  });
});

describe('sections', () => {
  const inComponents = STORIES.map(item => ({
    ...item,
    group: item.group ?? 'components',
  }));
  const withGuides = [
    ...inComponents,
    story('guides-theming', 'Theming', ['Default'], 'guides'),
  ];
  const sections = buildSections(withGuides, [
    ...GROUPS,
    { id: 'guides', title: 'Guides' },
  ]);

  it('lists sections closed, with their story counts', () => {
    const rows = treeRows(sections, {
      closed: [],
      openSection: null,
      active: IDLE,
    });

    expect(rows.map(row => [row.kind, row.label, row.count])).toEqual([
      ['story', 'Welcome', undefined],
      ['section', 'Components', 3],
      ['section', 'Guides', 1],
    ]);
  });

  it('opens one section in place and keeps the others in the list', () => {
    const rows = treeRows(sections, {
      closed: [],
      openSection: 'section:components',
      active: IDLE,
    });

    expect(
      rows.map(row => [row.kind, row.label, row.depth ?? 0, Boolean(row.open)])
    ).toEqual([
      ['story', 'Welcome', 0, false],
      ['section', 'Components', 0, true],
      ['story', 'Button', 1, false],
      ['folder', 'Forms', 1, true],
      ['story', 'Input', 2, false],
      ['story', 'Select', 2, false],
      ['section', 'Guides', 0, false],
    ]);
  });

  it('marks the closed section and the closed folder that hold the open story', () => {
    const active = { storyId: 'components-forms-input' };
    const allClosed = treeRows(sections, {
      closed: [],
      openSection: null,
      active,
    });
    const folderClosed = treeRows(sections, {
      closed: ['components/Components/Forms'],
      openSection: 'section:components',
      active,
    });

    expect(allClosed.map(row => [row.label, Boolean(row.current)])).toEqual([
      ['Welcome', false],
      ['Components', true],
      ['Guides', false],
    ]);
    expect(folderClosed.map(row => [row.label, Boolean(row.current)])).toEqual([
      ['Welcome', false],
      ['Components', false],
      ['Button', false],
      ['Forms', true],
      ['Guides', false],
    ]);
  });

  it('lists a single section without a row of its own', () => {
    const rows = treeRows(buildSections(inComponents, GROUPS), {
      closed: ['components/Components/Forms'],
      openSection: null,
      active: IDLE,
    });

    expect(rows.map(row => [row.kind, row.label])).toEqual([
      ['story', 'Welcome'],
      ['story', 'Button'],
      ['folder', 'Forms'],
    ]);
  });

  it('lists the section and folders that contain a story', () => {
    expect(ancestorKeys(sections, 'components-forms-input')).toEqual({
      section: 'section:components',
      folders: ['components/Components/Forms'],
    });
    expect(ancestorKeys(sections, 'missing')).toBeNull();
  });
});

describe('folder arrangement', () => {
  const placed = [
    {
      ...story('a', 'Anything/Here'),
      folders: ['Checkout', 'Payment'],
      label: 'PaymentCard',
    },
    {
      ...story('b', 'Anything/There'),
      folders: ['Checkout', 'Payment'],
      label: 'RuleCard',
    },
    { ...story('c', 'Other'), folders: ['Button'], label: 'Button' },
  ];

  it('uses the folders from the manifest instead of the title', () => {
    expect(pathSegments(placed[0])).toEqual([
      'Checkout',
      'Payment',
      'PaymentCard',
    ]);
    expect(pathSegments(STORIES[0])).toEqual(['Components', 'Button']);
  });

  it('joins a chain of single folders into one row', () => {
    const [section] = buildSections(placed, []);
    expect(section.nodes.map(node => [node.kind, node.label])).toEqual([
      ['story', 'Button'],
      ['folder', 'Checkout / Payment'],
    ]);
  });

  it('searches by the same path that the tree shows', () => {
    const rows = searchRows(placed, 'rule');
    expect(rows[0].label).toBe('Checkout / Payment / RuleCard');
  });
});

describe('searchRows', () => {
  it('finds stories by title and lists matching variants under them', () => {
    const rows = searchRows(STORIES, 'loading');
    expect(rows.map(row => [row.kind, row.label])).toEqual([
      ['story', 'Components / Button'],
      ['variant', 'Loading'],
    ]);
  });

  it('ranks a direct title match above a loose one', () => {
    const rows = searchRows(STORIES, 'input');
    expect(rows[0].story.id).toBe('components-forms-input');
  });
});
