import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { select } from '@inquirer/prompts';
import chalk from 'chalk';
import figlet from 'figlet';
import { args } from './lib';

type BootConfig = {
  appName: string;
  basePath: string;
  beforeBoot?: () => Promise<void>;
  clearConsoleOnBoot?: boolean; // default: true
};

const TASK_FILE_PATTERN = /\.(m|c)?(t|j)s$/;

async function analyzePath(currentPath: string) {
  const entries = readdirSync(currentPath, { withFileTypes: true })
    .filter((entry) => (entry.isDirectory() || TASK_FILE_PATTERN.test(entry.name)) && !entry.name.startsWith('_'))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (entries.length === 0) {
    throw new Error(`Dead end reached: ${currentPath}`);
  }

  const firstEntry = entries[0];
  if (!firstEntry) {
    throw new Error(`No entries found in: ${currentPath}`);
  }

  const isDirectoryMode = firstEntry.isDirectory();

  if (
    (
      isDirectoryMode && entries.some((entry) => entry.isFile())
    )
    || (
      !isDirectoryMode && entries.some((entry) => entry.isDirectory())
    )
  ) {
    throw new Error(`There can either be directories or task-files: ${currentPath}`);
  }

  const result = await select<string>({
    message: isDirectoryMode ? 'Select directory' : 'Select task to launch',
    choices: entries.map((entry) => ({
      value: entry.name,
      name: entry.name.replace(TASK_FILE_PATTERN, ''),
    })),
  });

  if (isDirectoryMode) {
    await analyzePath(`${currentPath}/${result}`);
  } else {
    const moduleLink = pathToModuleHref(`${currentPath}/${result}`);

    await import(moduleLink);
  }
}

function pathToModuleHref(filePath: string): string {
  return pathToFileURL(
    resolve(filePath),
  ).href;
}

export async function boot(config: BootConfig) {
  const {
    appName,
    basePath,
    beforeBoot,
    clearConsoleOnBoot = true,
  } = config;
  const { task } = args;

  if (!task) {
    if (clearConsoleOnBoot) {
      console.clear();
    }

    console.log(
      chalk.green(
        figlet.textSync(appName, { font: 'Star Wars', horizontalLayout: 'full' }),
      ),
    );
  }

  if (beforeBoot) {
    await beforeBoot();
  }

  if (task && typeof task === 'string') {
    await import(pathToModuleHref(`${basePath}/${task}`));
  } else {
    await analyzePath(basePath);
  }
}
