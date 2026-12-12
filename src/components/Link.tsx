import { ComponentPropsWithoutRef, forwardRef } from "react";

interface LinkProps extends Omit<ComponentPropsWithoutRef<"a">, "href"> {
  to: string;
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(({ to, ...props }, ref) => (
  <a ref={ref} href={to} {...props} />
));

Link.displayName = "Link";
