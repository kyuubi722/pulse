// OWNER: dev5.
import type { HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className = "", ...rest }: CardProps) {
  const classes = `pulse-card${interactive ? " pulse-card--interactive" : ""}${className ? ` ${className}` : ""}`;
  return <div className={classes} {...rest} />;
}
