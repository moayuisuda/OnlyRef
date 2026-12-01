import type { ComponentPropsWithRef } from "react";
import { clsx } from "clsx";

export const TitleBarButton = ({
  className,
  ...props
}: ComponentPropsWithRef<"button">) => (
  <button
    type="button"
    className={clsx(
      "flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-white/[0.06] hover:text-white",
      className,
    )}
    {...props}
  />
);
