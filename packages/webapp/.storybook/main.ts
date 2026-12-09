import type { StorybookConfig } from '@storybook/react-vite'
import path from 'path'
import { fileURLToPath } from 'url'
import { mergeConfig } from 'vite'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|jsx|ts|tsx)'],

  addons: [
    getAbsolutePath('@storybook/addon-links'),
    getAbsolutePath('@storybook/addon-docs'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },

  async viteFinal(config) {
    return mergeConfig(config, {
      resolve: {
        tsconfigPaths: true,
        alias: [
          {
            // Prevent yjs from being imported twice (from its CommonJS and ECMAScript version), by forcing an alias on it
            // More info: https://github.com/yjs/yjs/issues/438
            find: 'yjs',
            replacement: path.resolve(
              dirname,
              '../../../node_modules/yjs/dist/yjs.mjs'
            ),
          },
        ],
      },
    })
  },
}

export default config

// Resolve the absolute path of a package, needed in a monorepo
// where packages are hoisted to the root node_modules
function getAbsolutePath(value: string): string {
  return path.dirname(
    fileURLToPath(import.meta.resolve(`${value}/package.json`))
  )
}
