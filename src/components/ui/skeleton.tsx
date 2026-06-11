import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export const Skeleton = ({ className, ...props }: SkeletonProps) => (
  <div
    className={cn("animate-pulse rounded-xl bg-slate-200/70", className)}
    {...props}
  />
);


