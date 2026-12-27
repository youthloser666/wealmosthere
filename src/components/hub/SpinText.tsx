"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export interface SpinTextProps {
  text: string;
  orientation?: "vertical" | "horizontal";
  className?: string;
}

export function SpinText({
  text,
  orientation = "vertical",
  className = "",
}: SpinTextProps) {
  const prevTextRef = useRef(text);
  const [flipTick, setFlipTick] = useState(0);

  useEffect(() => {
    if (prevTextRef.current !== text) {
      prevTextRef.current = text;
      setFlipTick((tick) => tick + 1);
    }
  }, [text]);

  const chars = Array.from(text);
  const isVertical = orientation === "vertical";
  const orientationClass = isVertical
    ? "spin-text-vertical"
    : "spin-text-horizontal";
  const flipClass =
    flipTick > 0
      ? isVertical
        ? "spin-char-flip-vertical"
        : "spin-char-flip-horizontal"
      : "";

  return (
    <span className={`inline-block ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      <span
        key={flipTick}
        aria-hidden="true"
        className={`spin-text-slots ${orientationClass}`}
      >
        {chars.map((char, idx) => {
          const glyph = char === " " ? "\u00A0" : char;
          const style = { "--spin-i": idx } as CSSProperties;
          return (
            <span key={idx} className="spin-char" style={style}>
              <span className={`spin-char-front ${flipClass}`.trim()}>
                {glyph}
              </span>
              <span className="spin-char-back">{glyph}</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
