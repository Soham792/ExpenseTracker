"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { formatINR } from "@/lib/utils";

interface AnimatedNumberProps {
  value: number;
  decimals?: boolean;
  hidden?: boolean;
  prefix?: string;
  animateOnMount?: boolean;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = true,
  hidden = false,
  prefix = "",
  animateOnMount = true,
  className,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(() =>
    animateOnMount ? 0 : value
  );
  const prevValueRef = useRef(animateOnMount ? 0 : value);

  useEffect(() => {
    const from = prevValueRef.current;
    const to = value;
    if (from === to) {
      setDisplayValue(to);
      return;
    }

    const controls = animate(from, to, {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
      onComplete: () => {
        prevValueRef.current = to;
      },
    });

    return () => {
      controls.stop();
      prevValueRef.current = to;
    };
  }, [value]);

  if (hidden) {
    return (
      <span className={className} aria-label="Balance hidden">
        {prefix}₹••••••
      </span>
    );
  }

  return (
    <span className={className}>
      {prefix}
      {formatINR(displayValue, decimals)}
    </span>
  );
}
