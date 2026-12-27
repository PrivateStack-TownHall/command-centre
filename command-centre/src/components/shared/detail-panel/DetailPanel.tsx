import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface DetailPanelProps {
  isOpen: boolean;
  children: ReactNode;
}

export default function DetailPanel({ isOpen, children }: DetailPanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 390, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 28 }}
          className="cc-card max-w-full shrink-0 overflow-hidden"
        >
          <div className="h-full min-w-0 overflow-y-auto">{children}</div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
