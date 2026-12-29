import { describe, expect, it } from "vitest"

import { dashboardNavPaths, getActiveNavId } from "@/lib/dashboard-nav"

describe("dashboard nav", () => {
  it("includes a dedicated move-ins path", () => {
    expect(dashboardNavPaths["move-ins"]).toBe("/dashboard/move-ins")
  })

  it("marks move-ins active for that route", () => {
    expect(getActiveNavId("/dashboard/move-ins")).toBe("move-ins")
    expect(getActiveNavId("/dashboard")).toBe("storage")
    expect(getActiveNavId("/dashboard/deliveries")).toBe("deliveries")
  })
})
