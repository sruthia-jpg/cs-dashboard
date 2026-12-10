import { Suspense } from "react";
import RenewalsShell from "@/components/RenewalsShell";

export default function Page() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-text/50">Loading…</div>}>
      <RenewalsShell />
    </Suspense>
  );
}
