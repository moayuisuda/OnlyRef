import brandIconUrl from "../../resources/icon.svg";

type BrandIconProps = {
  className?: string;
  size?: number;
  title?: string;
};

export const BrandIcon = ({ className, size = 20, title }: BrandIconProps) => (
  <img
    src={brandIconUrl}
    width={size}
    height={size}
    className={className}
    alt={title ?? ""}
    title={title}
    aria-hidden={title ? undefined : true}
    draggable={false}
  />
);
