import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

type CardProps = HTMLAttributes<HTMLDivElement>;

export const Card = ({ className, ...props }: CardProps) => (
  <div
    className={cn(
      "rounded-3xl border border-slate-100 bg-white p-6 shadow-sm",
      className,
    )}
    {...props}
  />
);


