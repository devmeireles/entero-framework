const args = process.argv.slice(2);

const command = args[0];

if (command === undefined || command === "--help" || command === "-h") {
  console.log(`
Entero Framework

Usage:
  entero <command>

Commands:
  init       Initialize Entero in a project
  validate   Validate project architecture
  generate   Generate project artifacts

Options:
  --help     Show this help message
  --version  Show version
`);
} else if (command === "--version" || command === "-v") {
  console.log("Entero Framework v0.1.0");
} else {
  console.error(`Unknown command: ${command}`);
  process.exitCode = 1;
}
