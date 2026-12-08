import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { loadWorkflow, type WorkflowLoadError } from "../../src/knowledge/workflow-loader.js";

const projectRoot = process.cwd();

const options = {
  schemaPath: resolve(projectRoot, "schemas/workflow.schema.json"),
  commonSchemaPath: resolve(projectRoot, "schemas/knowledge-document.schema.json"),
};

describe("Workflow loader", () => {
  it("loads an applicable workflow and preserves ordered phase guidance", async () => {
    const workflow = await loadWorkflow(
      resolve(projectRoot, "knowledge/workflows/greenfield/testing-strategy.yaml"),
      options,
    );

    expect(workflow.kind).toBe("workflow");
    expect(workflow.phases.map((phase) => phase.id)).toEqual([
      "clarify-behavior",
      "design-test-boundaries",
      "implement-with-feedback",
      "verify-and-integrate",
    ]);
    expect(workflow.phases[0]?.activities).toContain(
      "Translate requirements into observable outcomes and domain invariants.",
    );
  });

  it("reports schema-invalid workflows", async () => {
    await expect(
      loadWorkflow(resolve(projectRoot, "tests/fixtures/invalid-workflow.yaml"), options),
    ).rejects.toMatchObject({
      name: "WorkflowLoadError",
      stage: "schema",
    } satisfies Partial<WorkflowLoadError>);
  });

  it("reports missing workflow files", async () => {
    await expect(loadWorkflow("/non-existent/workflow.yaml", options)).rejects.toMatchObject({
      name: "WorkflowLoadError",
      stage: "read",
    } satisfies Partial<WorkflowLoadError>);
  });
});
