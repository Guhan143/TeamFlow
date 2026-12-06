
import { cn } from "../../lib/utils";

export default function Card({
  children,
  className,
  padding = "p-5",
}) {
  return (
    <div
      className={cn(
        "tf-card tf-anim-fade",
        padding,
        className,
      )}
    >
      {children}
    </div>
  );
}
