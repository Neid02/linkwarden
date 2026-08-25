import { describe, expect, it } from "vitest";
import { getCollectionPath } from "./getCollectionPath";

const collections = [
  { id: 1, name: "A" },
  { id: 2, name: "B", parentId: 1 },
  { id: 3, name: "C", parentId: 2 },
  { id: 4, name: "Orphan" },
];

describe("getCollectionPath", () => {
  it("returns the full path from root to the collection", () => {
    expect(getCollectionPath(collections, 3)).toEqual([
      { id: 1, name: "A" },
      { id: 2, name: "B" },
      { id: 3, name: "C" },
    ]);
  });

  it("returns the collection itself for a root collection", () => {
    expect(getCollectionPath(collections, 1)).toEqual([
      { id: 1, name: "A" },
    ]);
  });

  it("returns an empty array for an unknown collection id", () => {
    expect(getCollectionPath(collections, 99)).toEqual([]);
  });

  it("returns an empty array when no collection id is provided", () => {
    expect(getCollectionPath(collections, null)).toEqual([]);
    expect(getCollectionPath(collections, undefined)).toEqual([]);
  });

  it("terminates on cyclic parent relations", () => {
    const cyclic = [
      { id: 1, name: "A", parentId: 2 },
      { id: 2, name: "B", parentId: 1 },
    ];
    expect(getCollectionPath(cyclic, 1).length).toBeLessThanOrEqual(2);
  });
});