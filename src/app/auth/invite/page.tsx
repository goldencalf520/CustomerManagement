import { Suspense } from "react";
import { InviteForm } from "@/components/auth/InviteForm";

export default function InvitePage() {
  return (
    <Suspense fallback={null}>
      <InviteForm appHome="/customers" />
    </Suspense>
  );
}
