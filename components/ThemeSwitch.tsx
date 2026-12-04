"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { applyTheme, readStoredTheme, storeTheme, type Theme } from "@/lib/theme";

const OPTIONS: { value: Theme; label: string; Icon: typeof Monitor }[] = [
  { value: "device", label: "Match my device", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
];

export function ThemeSwitch() {
  // The server cannot know the stored choice, so the switch starts neutral and
  // settles on the first client render. The colours themselves are already
  // correct by then: the script in app/layout.tsx applied them before paint.
  const [theme, setTheme] = useState<Theme>("device");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setTheme(readStoredTheme());
    setReady(true);
  }, []);

  function choose(next: Theme) {
    setTheme(next);
    storeTheme(next);
    applyTheme(next);
  }

  return (
    <div className="theme-switch" role="radiogroup" aria-label="Colour theme">
      {OPTIONS.map(({ value, label, Icon }) => {
        const on = ready && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={label}
            title={label}
            className={`theme-option${on ? " is-on" : ""}`}
            onClick={() => choose(value)}
          >
            <Icon aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
