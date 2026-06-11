import { Suspense } from "react";
import { PlateBatchReviewPage } from "@/components/features/plate-recognition/plate-batch-review-page";
import { Skeleton } from "@/components/ui/skeleton";

function PlateBatchReviewFallback() {
  return (
    <section className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-40 w-full" />
    </section>
  );
}

export default function PlateBatchReviewRoutePage() {
  return (
    <Suspense fallback={<PlateBatchReviewFallback />}>
      <PlateBatchReviewPage />
    </Suspense>
  );
}
