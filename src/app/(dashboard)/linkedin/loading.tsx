import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function LinkedInLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="border-[rgba(255,255,255,0.06)]">
            <div className="p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-12 mt-3" />
            </div>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-10 w-48" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-5 w-32" />
            {Array.from({ length: 2 }).map((_, j) => (
              <div
                key={j}
                className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#1A1A1A] p-4"
              >
                <Skeleton className="h-5 w-64" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-4 w-3/4 mt-1" />
                <div className="flex gap-2 mt-3">
                  {Array.from({ length: 3 }).map((_, k) => (
                    <Skeleton key={k} className="h-6 w-20" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
