import { defineConfig } from 'vitest/config';

// One run covers the packages, the API and the tools. The learner app uses
// Jest with jest-expo instead (tools landscape, section 9).
export default defineConfig({
  test: {
    projects: ['packages/*', 'services/*', 'tools'],
  },
});
