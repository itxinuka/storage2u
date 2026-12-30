import { BoxesView } from "@/components/ops/boxes-view"
import { PageHead } from "@/components/ops/page-head"
import { getBoxDrops, groupBoxDrops, type BoxDropGroups } from "@/lib/ops/box-drops"
import { getOpsToday } from "@/lib/ops/schedule-data"
import { createServiceRoleClient } from "@/lib/supabase/service"

export default async function OpsBoxesPage() {
  let groups: BoxDropGroups | null = null
  let loadError: string | null = null

  try {
    groups = groupBoxDrops(await getBoxDrops(createServiceRoleClient()), getOpsToday())
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Failed to load empty boxes"
  }

  if (loadError || !groups) {
    return (
      <PageHead title="Empty boxes" sub="Empty boxes could not be loaded">
        <p className="text-sm text-muted-foreground">{loadError}</p>
      </PageHead>
    )
  }

  return <BoxesView groups={groups} />
}
