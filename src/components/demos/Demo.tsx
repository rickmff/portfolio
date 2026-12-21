"use client";

import { isDemoId } from "./registry";
import { CornerPair, CornerSlider, CornerUi } from "./Corners";
import { LuckDentist, LuckManagers, LuckStreaks } from "./Luck";
import { StoicControl, StoicWeeks } from "./Stoic";
import { GapClick, GapCursor, GapPadding } from "./NavGap";
import { TabularDigits, TabularInline, TabularMono, TabularTable, TabularTimer } from "./TabularNums";

/** Renders a registered demo by id. An unknown id renders nothing, so a typo never breaks a post. */
export function Demo({ name }: { name: string }) {
  if (!isDemoId(name)) return null;
  switch (name) {
    case "tabular-digits":
      return <TabularDigits />;
    case "tabular-timer":
      return <TabularTimer />;
    case "tabular-table":
      return <TabularTable />;
    case "tabular-inline":
      return <TabularInline />;
    case "tabular-mono":
      return <TabularMono />;
    case "gap-cursor":
      return <GapCursor />;
    case "gap-click":
      return <GapClick />;
    case "gap-padding":
      return <GapPadding />;
    case "corner-pair":
      return <CornerPair />;
    case "corner-slider":
      return <CornerSlider />;
    case "corner-ui":
      return <CornerUi />;
    case "stoic-control":
      return <StoicControl />;
    case "stoic-weeks":
      return <StoicWeeks />;
    case "luck-streaks":
      return <LuckStreaks />;
    case "luck-dentist":
      return <LuckDentist />;
    case "luck-managers":
      return <LuckManagers />;
  }
}
