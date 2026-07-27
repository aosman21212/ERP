"use client";

import { Suspense } from "react";
import PaymentsPage from "./PaymentsInner";
import { Spinner } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <PaymentsPage />
    </Suspense>
  );
}
