// OWNER: dev5.
import type { CSSProperties, HTMLAttributes } from "react";

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}

export function Skeleton({ width = "100%", height = 16, rounded = false, className = "", style, ...rest }: SkeletonProps) {
  const mergedStyle: CSSProperties = {
    width,
    height,
    borderRadius: rounded ? "var(--radius-full)" : undefined,
    ...style,
  };
  return (
    <span
      aria-hidden="true"
      className={`pulse-skeleton${className ? ` ${className}` : ""}`}
      style={mergedStyle}
      {...rest}
    />
  );
}
