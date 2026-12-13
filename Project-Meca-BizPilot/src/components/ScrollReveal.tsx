
"use client";

import { useEffect, useRef } from "react";
import { motion, useAnimationControls, useInView } from "framer-motion";

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export default function ScrollReveal({
  children,
  delay = 0,
  className = "",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, {
    once: false,
    amount: 0.15,
  });

  const controls = useAnimationControls();

  useEffect(() => {
    if (isInView) {
      controls.start({
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
          duration: 0.65,
          delay,
          ease: [0.22, 1, 0.36, 1],
        },
      });
    } else {
      controls.start({
        opacity: 0,
        y: 35,
        scale: 0.98,
        transition: {
          duration: 0.4,
          ease: "easeInOut",
        },
      });
    }
  }, [isInView, controls, delay]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 35, scale: 0.98 }}
      animate={controls}
      className={className}
    >
      {children}
    </motion.div>
  );
}
