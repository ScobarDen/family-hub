import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { capture, grow, nameOf } from "./driver.mjs";

const pad = 24;

// One picture of an element per state: rest, hover, focus (by keyboard), pressed.
export async function state({ overScreens, worktree, out, states, target, selector, nth }) {
  if (!target && !selector)
    throw new Error("state needs --target 'accessible name' (several with ;) or --selector css");
  mkdirSync(out, { recursive: true });
  const names = selector ? [undefined] : target.split(";").map((each) => each.trim());
  await overScreens(worktree, async (job) => {
    const {
      tab,
      opened: { page },
      variant,
      screen,
    } = job;
    await grow(tab, job.opened, job);
    for (const name of names) {
      const options = selector ? { selector, nth } : { nth };
      for (const each of states) {
        const visit = {
          rest: page.locate,
          hover: page.hover,
          focus: page.focus,
          pressed: page.press,
        }[each];
        if (!visit) throw new Error(`unknown state ${each}: rest, hover, focus, pressed`);
        const box = await visit(name, options);
        await page.settle();
        // Page coordinates: the shot is cut from the document, not from the window.
        const scroll = await page.evaluate("({ x: scrollX, y: scrollY })");
        const left = Math.max(0, box.left + scroll.x - pad),
          top = Math.max(0, box.top + scroll.y - pad);
        const clip = {
          x: left,
          y: top,
          width: Math.min(box.width + 2 * pad, variant.width - left),
          height: box.height + 2 * pad,
        };
        const label = (name ?? selector).replaceAll(/[^\p{L}\d]+/gu, "-").slice(0, 40);
        writeFileSync(
          join(out, `${nameOf(screen, variant)}__${label}-${each}.png`),
          await capture(tab, clip),
        );
        await page.leave(each === "pressed");
      }
    }
  });
}
