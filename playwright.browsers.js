import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'

export default defineConfig({
  ...base,
  // Clipboard permission emulation is Chromium-specific.
  grepInvert: /draw, copy, scan and print/,
  projects: [
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 390, height: 844 } } },
    {
      name: 'webkit',
      use: { ...base.projects[1].use, browserName: 'webkit' },
    },
  ],
})
