import type { Command, Option } from 'commander';

export interface CommandReferenceOption {
  flags: string;
  long: string | undefined;
  short: string | undefined;
  attributeName: string;
  description: string;
  defaultValue: unknown;
  argChoices: readonly string[] | undefined;
  requiredArgument: boolean;
  optionalArgument: boolean;
  variadic: boolean;
}

export interface CommandReference {
  name: string;
  description: string;
  usage: string;
  options: CommandReferenceOption[];
}

function inspectOption(option: Option): CommandReferenceOption {
  return {
    flags: option.flags,
    long: option.long,
    short: option.short,
    attributeName: option.attributeName(),
    description: option.description,
    defaultValue: option.defaultValue,
    argChoices: option.argChoices,
    requiredArgument: option.required,
    optionalArgument: option.optional,
    variadic: option.variadic,
  };
}

export function extractCommandReference(command: Command): CommandReference {
  return {
    name: command.name(),
    description: command.description(),
    usage: command.usage(),
    options: command.options.map(inspectOption),
  };
}
