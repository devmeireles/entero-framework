import { readdir, realpath } from "node:fs/promises";
import { dirname, extname, relative, resolve } from "node:path";

import * as ts from "typescript";

import { isWithinDirectory, SOURCE_EXTENSIONS, type ModuleDefinition } from "./fitness-config.js";

export interface ModuleBoundaryViolation {
  readonly importer: string;
  readonly imported: string;
  readonly targetModule: string;
  readonly line: number;
}

export interface ModuleDependencyCycle {
  readonly modules: readonly string[];
}

export interface ModuleBoundaryCheckResult {
  readonly violations: readonly ModuleBoundaryViolation[];
  readonly dependencyCycles: readonly ModuleDependencyCycle[];
}

async function collectSourceFiles(directory: string): Promise<readonly string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = resolve(directory, entry.name);
      if (entry.isDirectory() && entry.name !== "node_modules" && entry.name !== ".git") {
        return collectSourceFiles(entryPath);
      }
      if (
        entry.isFile() &&
        SOURCE_EXTENSIONS.has(extname(entry.name)) &&
        !/\.d\.(?:ts|mts|cts)$/.test(entry.name)
      ) {
        return [await realpath(entryPath)];
      }
      return [];
    }),
  );

  return nested.flat().sort();
}

function getProjectCompilerOptions(workingDirectory: string): ts.CompilerOptions {
  const configPath = ts.findConfigFile(workingDirectory, ts.sys.fileExists, "tsconfig.json");
  if (configPath === undefined) {
    throw new Error(
      '"tsconfig.json" is required to resolve TypeScript imports for fitness checks.',
    );
  }

  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error !== undefined) {
    throw new Error(
      `Could not read tsconfig.json: ${ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n")}`,
    );
  }

  const parsedConfig = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(configPath),
    undefined,
    configPath,
  );
  const errors = parsedConfig.errors.filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );
  if (errors.length > 0) {
    throw new Error(
      `Could not parse tsconfig.json: ${errors
        .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"))
        .join("\n")}`,
    );
  }

  return parsedConfig.options;
}

function matchesPathAlias(specifier: string, compilerOptions: ts.CompilerOptions): boolean {
  return Object.keys(compilerOptions.paths ?? {}).some((pattern) => {
    const wildcardIndex = pattern.indexOf("*");
    if (wildcardIndex < 0) {
      return specifier === pattern;
    }

    const prefix = pattern.slice(0, wildcardIndex);
    const suffix = pattern.slice(wildcardIndex + 1);
    return specifier.startsWith(prefix) && specifier.endsWith(suffix);
  });
}

function getImportSpecifiers(sourceFile: ts.SourceFile): readonly ts.StringLiteral[] {
  const specifiers: ts.StringLiteral[] = [];

  for (const statement of sourceFile.statements) {
    if (
      (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) &&
      statement.moduleSpecifier !== undefined &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      specifiers.push(statement.moduleSpecifier);
    } else if (
      ts.isImportEqualsDeclaration(statement) &&
      ts.isExternalModuleReference(statement.moduleReference) &&
      statement.moduleReference.expression !== undefined &&
      ts.isStringLiteral(statement.moduleReference.expression)
    ) {
      specifiers.push(statement.moduleReference.expression);
    }
  }

  const visit = (node: ts.Node): void => {
    const [argument] = ts.isCallExpression(node) ? node.arguments : [];
    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      specifiers.push(node.argument.literal);
    }
    if (
      ts.isCallExpression(node) &&
      node.arguments.length === 1 &&
      argument !== undefined &&
      ts.isStringLiteral(argument) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require"))
    ) {
      specifiers.push(argument);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  return specifiers;
}

function findDependencyCycles(
  dependencies: ReadonlyMap<string, ReadonlySet<string>>,
): readonly ModuleDependencyCycle[] {
  const states = new Map<string, "visiting" | "visited">();
  const stack: string[] = [];
  const cycleKeys = new Set<string>();
  const cycles: ModuleDependencyCycle[] = [];

  const visit = (moduleName: string): void => {
    states.set(moduleName, "visiting");
    stack.push(moduleName);

    for (const dependency of [...(dependencies.get(moduleName) ?? [])].sort()) {
      const state = states.get(dependency);
      if (state === "visiting") {
        const cycleStart = stack.indexOf(dependency);
        const cycle = [...stack.slice(cycleStart), dependency];
        const cycleModules = cycle.slice(0, -1);
        const rotations = cycleModules.map((_, index) =>
          [...cycleModules.slice(index), ...cycleModules.slice(0, index)].join(" -> "),
        );
        const canonical = rotations.sort()[0];

        if (canonical !== undefined && !cycleKeys.has(canonical)) {
          cycleKeys.add(canonical);
          cycles.push({ modules: cycle });
        }
      } else if (state === undefined) {
        visit(dependency);
      }
    }

    stack.pop();
    states.set(moduleName, "visited");
  };

  for (const moduleName of [...dependencies.keys()].sort()) {
    if (states.get(moduleName) === undefined) {
      visit(moduleName);
    }
  }

  return cycles.sort((left, right) =>
    left.modules.join(" -> ").localeCompare(right.modules.join(" -> ")),
  );
}

export async function checkModuleBoundaries(
  workingDirectory: string,
  modules: readonly ModuleDefinition[],
): Promise<ModuleBoundaryCheckResult> {
  const compilerOptions = getProjectCompilerOptions(workingDirectory);
  const moduleFiles = await Promise.all(
    modules.map(async (module) => ({
      module,
      files: await collectSourceFiles(module.absoluteRoot),
    })),
  );
  const program = ts.createProgram(
    moduleFiles.flatMap(({ files }) => files),
    compilerOptions,
  );
  const violations: ModuleBoundaryViolation[] = [];
  const dependencies = new Map(modules.map(({ name }) => [name, new Set<string>()]));

  for (const { module, files } of moduleFiles) {
    for (const filePath of files) {
      const sourceFile = program.getSourceFile(filePath);
      if (sourceFile === undefined) {
        throw new Error(`TypeScript could not load module source "${filePath}".`);
      }

      const syntaxDiagnostics = program.getSyntacticDiagnostics(sourceFile);
      if (syntaxDiagnostics.length > 0) {
        const diagnostics = syntaxDiagnostics.map((diagnostic) => {
          const line = diagnostic.file?.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line;
          return `${line === undefined ? "" : `line ${line + 1}: `}${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`;
        });
        throw new Error(
          `Could not parse module source "${relative(workingDirectory, filePath)}": ${diagnostics.join("; ")}`,
        );
      }

      const recordTarget = async (targetPath: string, line: number): Promise<void> => {
        const canonicalTarget = await realpath(targetPath);
        const targetModule = modules.find((candidate) =>
          isWithinDirectory(canonicalTarget, candidate.absoluteRoot),
        );
        if (targetModule === undefined || targetModule === module) {
          return;
        }

        dependencies.get(module.name)?.add(targetModule.name);
        if (canonicalTarget === targetModule.absolutePublicApi) {
          return;
        }

        violations.push({
          importer: relative(workingDirectory, filePath),
          imported: relative(workingDirectory, canonicalTarget),
          targetModule: targetModule.name,
          line,
        });
      };

      for (const specifier of getImportSpecifiers(sourceFile)) {
        const resolved = ts.resolveModuleName(
          specifier.text,
          filePath,
          compilerOptions,
          ts.sys,
        ).resolvedModule;
        if (resolved === undefined) {
          if (specifier.text.startsWith(".") || matchesPathAlias(specifier.text, compilerOptions)) {
            const line =
              sourceFile.getLineAndCharacterOfPosition(specifier.getStart(sourceFile)).line + 1;
            throw new Error(
              `Could not resolve local import "${specifier.text}" in ${relative(workingDirectory, filePath)}:${line}; fitness checks cannot verify this dependency.`,
            );
          }
          continue;
        }

        const line =
          sourceFile.getLineAndCharacterOfPosition(specifier.getStart(sourceFile)).line + 1;
        await recordTarget(resolve(resolved.resolvedFileName), line);
      }

      for (const reference of sourceFile.referencedFiles) {
        const line = sourceFile.getLineAndCharacterOfPosition(reference.pos).line + 1;
        const referencePath = resolve(dirname(filePath), reference.fileName);
        try {
          await recordTarget(referencePath, line);
        } catch (error: unknown) {
          const detail = error instanceof Error ? error.message : String(error);
          throw new Error(
            `Could not resolve TypeScript reference "${reference.fileName}" in ${relative(workingDirectory, filePath)}:${line}: ${detail}`,
            { cause: error },
          );
        }
      }
    }
  }

  return {
    violations,
    dependencyCycles: findDependencyCycles(dependencies),
  };
}
