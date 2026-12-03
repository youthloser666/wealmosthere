"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      toastOptions={{
        style: {
          background: "#121610",
          color: "#f4f1ea",
          border: "1px solid rgba(197, 155, 78, 0.45)",
        },
      }}
      {...props}
    />
  );
}
