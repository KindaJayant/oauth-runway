import { Suspense } from "react";
import { LiveRun } from "@/components/LiveRun";

export default function GeneratePage() {
  return (
    <Suspense>
      <LiveRun />
    </Suspense>
  );
}
