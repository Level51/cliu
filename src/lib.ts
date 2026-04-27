import { confirm, input, select } from '@inquirer/prompts';
import chalk from 'chalk';
import minimist from 'minimist';

type RequireInputConfig = {
  message?: string;
};

type RequireFlagConfig = {
  default: boolean;
} & RequireInputConfig;

export const args = minimist(process.argv.slice(2));

function getLastValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value[value.length - 1];
  }

  return value;
}

function parseBoolean(value: unknown): boolean | undefined {
  const finalValue = getLastValue(value);

  if (typeof finalValue === 'boolean') {
    return finalValue;
  }

  if (finalValue === 'true') {
    return true;
  }

  if (finalValue === 'false') {
    return false;
  }

  return undefined;
}

export async function requireInput(inputName: string, config?: RequireInputConfig): Promise<string> {
  const inputValue = getLastValue(args[inputName]);
  if (inputValue !== undefined) {
    return String(inputValue);
  }

  const {
    message = `Provide a value for "${inputName}"`,
  } = config || {};

  return input({
    message,
    required: true,
  });
}

export async function requireFlag(flagName: string, config: RequireFlagConfig): Promise<boolean> {
  const parsedFlag = parseBoolean(args[flagName]);
  if (parsedFlag !== undefined) {
    return parsedFlag;
  }

  const {
    message = `Should set flag "${flagName}"?`,
  } = config || {};

  return confirm({
    message,
    default: config.default,
  });
}

export async function requireOption<T extends string>(fieldName: string, choices: readonly T[], config?: RequireInputConfig): Promise<T> {
  const fieldValue = getLastValue(args[fieldName]);
  if (typeof fieldValue === 'string' && choices.includes(fieldValue as T)) {
    return fieldValue as T;
  }

  if (fieldValue !== undefined) {
    console.log(
      chalk.yellow(`Warning: ${fieldValue} is not a valid option`),
      choices,
    );
  }

  const {
    message = `Please pick a value for "${fieldName}"?`,
  } = config || {};

  return select<T>({
    message,
    choices: choices.map((choice) => ({
      value: choice,
      name: choice,
    })),
  });
}
