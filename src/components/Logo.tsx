import Image from "next/image";

export default function Logo({
  size = 36,
  className = "",
  priority = false,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/rays-ev-service-logo.webp"
      alt="Ray's EV Service"
      width={size}
      height={size}
      priority={priority}
      className={className}
    />
  );
}
