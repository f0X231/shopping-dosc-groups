import { cn, discountPercent, formatPrice } from "@/lib/utils";

interface PriceTagProps {
  price: string;
  originalPrice: string | null;
  size?: "sm" | "lg";
}

export function PriceTag({ price, originalPrice, size = "sm" }: PriceTagProps) {
  const discount = discountPercent(price, originalPrice);

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={cn("font-extrabold text-sale", size === "lg" ? "text-2xl" : "text-lg")}>
        {formatPrice(price)}
      </span>
      {discount !== null && originalPrice ? (
        <>
          <s className="text-sm text-muted-foreground">{formatPrice(originalPrice)}</s>
          <span className="rounded bg-sale/10 px-1.5 py-0.5 text-xs font-bold text-sale">-{discount}%</span>
        </>
      ) : null}
    </div>
  );
}
