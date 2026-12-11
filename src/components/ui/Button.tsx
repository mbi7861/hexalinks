"use client";

import { forwardRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  href?: string;
}

const sizeStyles: Record<Size, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", href, className, children, ...props }, ref) => {
    const variantClass = variant === "ghost"
      ? ""
      : variant === "primary"
        ? "cb-btn -filled"
        : "cb-btn";

    if (variant === "ghost") {
      const classes = cn(
        "inline-flex items-center justify-center font-medium transition-colors duration-200 text-black/50 hover:text-black",
        sizeStyles[size],
        className
      );
      if (href) {
        return <Link href={href} className={classes}>{children}</Link>;
      }
      return <button ref={ref} className={classes} {...props}>{children}</button>;
    }

    const classes = cn(variantClass, sizeStyles[size], className);
    const content = (
      <>
        <span className="cb-btn-ripple"><span></span></span>
        <span className="cb-btn-text">
          <span data-text={typeof children === "string" ? children : ""}>{children}</span>
        </span>
      </>
    );

    if (href) {
      return <Link href={href} className={classes}>{content}</Link>;
    }

    return (
      <button ref={ref} className={classes} {...(props as React.ComponentPropsWithoutRef<"button">)}>
        {content}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
