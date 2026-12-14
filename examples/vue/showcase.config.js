import { defineConfig } from '@chatwoot/showcase';

export default defineConfig({
  title: 'Showcase example',
  groups: [
    { id: 'guides', title: 'Guides' },
    { id: 'components', title: 'Components', include: () => true },
  ],
  globals: [
    {
      id: 'density',
      label: 'Density',
      options: ['comfortable', 'compact'],
      default: 'comfortable',
    },
  ],
});
