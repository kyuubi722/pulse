// Buttons from assets/design (v2): primary is light, secondary is surface-2, danger is outlined.
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "pill";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...rest
}: ButtonProps) {
  const classes = `pulse-btn pulse-btn--${variant} pulse-btn--${size}${className ? ` ${className}` : ""}`;
  return <button type={type} className={classes} {...rest} />;
}
