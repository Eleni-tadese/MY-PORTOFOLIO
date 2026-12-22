"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";

/** Counts one view of the page it is placed on. */
export default function Track() {
  useEffect(() => {
    track(window.location.pathname);
  }, []);
  return null;
}
