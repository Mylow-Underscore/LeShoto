"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { RobotPose } from "./RobotCanvas";

// three.js n'est chargé (et le canvas monté) que lorsque le robot entre dans le viewport.
const RobotCanvas = dynamic(() => import("./RobotCanvas").then((m) => m.RobotCanvas), {
  ssr: false,
  loading: () => null,
});

type NeonRobot3DProps = {
  pose?: RobotPose;
  className?: string;
};

export function NeonRobot3D({ pose = "wave", className }: NeonRobot3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} aria-hidden="true">
      {inView ? <RobotCanvas pose={pose} /> : null}
    </div>
  );
}