import { createAutoColumns, exportValue, isHiddenField } from "@/features/applications/columns/createAutoColumns";

describe("exportValue", () => {
  it("exports readable relation labels without serializing nested records", () => {
    expect(exportValue({ fullName: "Ana", email: "ana@example.com" })).toBe("Ana");
    expect(exportValue({ name: "Sensor", id: "123" })).toBe("Sensor");
    expect(exportValue({ orderNumber: "A-12", user: { fullName: "Ana" } })).toBe("A-12");
    expect(exportValue({ id: "123" })).toBe("");
    expect(exportValue(false)).toBe(false);
  });
});

describe("createAutoColumns", () => {
  it("hides raw id and foreign-key *Id columns and prepends a clean # index column", () => {
    const sample = {
      id: "723a4ded-0c35-41b1-8607-e31aa35ea7eb",
      userId: "5a8f6982-7656-491e-881e-44bf6df7e054",
      departmentId: "93f9d675-8cdf-46ed-83b4-8d577f49d0bf",
      jobId: "c7dd83ae-b194-4d2d-b0e0-5872cd9ba435",
      user: { fullName: "Sarah Mitchell", email: "sarah@example.com" },
      department: { name: "Sales" },
      job: { title: "Sales Executive" },
      salary: 12000000,
    };

    const columns = createAutoColumns(sample);
    const idsAndKeys = columns.map(
      (c) => (c as { accessorKey?: string; id?: string }).accessorKey ?? (c as { id?: string }).id,
    );

    expect(idsAndKeys[0]).toBe("__index");
    expect(idsAndKeys).not.toContain("id");
    expect(idsAndKeys).not.toContain("userId");
    expect(idsAndKeys).not.toContain("departmentId");
    expect(idsAndKeys).not.toContain("jobId");
    expect(idsAndKeys).toEqual(["__index", "user", "department", "job", "salary"]);
  });

  it("humanizes camelCase field names and special acronyms into readable headers", () => {
    const sample = { sku: "SKU-001", fullName: "Jane Doe", hireDate: "2024-01-01", _count: { comments: 2 } };

    const columns = createAutoColumns(sample);
    const headers = columns.map((c) => c.header);

    expect(headers).toEqual(["#", "SKU", "Full Name", "Hire Date", "Summary"]);
  });

  it("hides internal/sensitive fields", () => {
    expect(isHiddenField("id")).toBe(true);
    expect(isHiddenField("departmentId")).toBe(true);
    expect(isHiddenField("warehouse_id")).toBe(true);
    expect(isHiddenField("password")).toBe(true);
    expect(isHiddenField("createdAt")).toBe(true);
    expect(isHiddenField("name")).toBe(false);
  });

  it("skips raw relation arrays (e.g. images[], stocks[])", () => {
    const sample = { id: 1, name: "Product", images: [{ url: "a.png" }] };

    const columns = createAutoColumns(sample);
    const keys = columns.map((c) => (c as { accessorKey?: string }).accessorKey).filter(Boolean);

    expect(keys).toEqual(["name"]);
  });

  it("produces a cell renderer for every column", () => {
    const sample = { id: 1, name: "Product", price: 25000 };

    const columns = createAutoColumns(sample);

    columns.forEach((column) => {
      expect(typeof column.cell).toBe("function");
    });
  });
});
