// ABOUTME: Vite plugin that copies the 2014 version of the project into the build, unchanged.
// ABOUTME: The page links to it, and the development server serves it from its own folder.
import { cpSync } from 'node:fs';
import { basename } from 'node:path';
import type { Plugin } from 'vite';

const FOLDER = 'legacy/2014';

export function legacy(): Plugin {
  let outDir = '';
  return {
    name: 'copy-legacy',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    writeBundle() {
      cpSync(FOLDER, `${outDir}/${FOLDER}`, { recursive: true, filter: (path) => basename(path) !== '.DS_Store' });
    },
  };
}
