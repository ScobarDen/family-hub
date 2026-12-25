import { grow, nameOf } from "./driver.mjs";

// In the page: the ratio of every visible text and icon against what is painted under its centre.
function measure() {
  const free = document.head.appendChild(document.createElement("style"));
  free.textContent = "*{pointer-events:auto!important}";
  const brush = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const known = new Map();
  const rgba = (color) => {
    if (!known.has(color)) {
      brush.clearRect(0, 0, 1, 1);
      brush.fillStyle = color;
      brush.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = brush.getImageData(0, 0, 1, 1).data;
      known.set(color, [r, g, b, a / 255]);
    }
    return known.get(color);
  };
  const over = ([r, g, b, a], under) => [
    r * a + under[0] * (1 - a),
    g * a + under[1] * (1 - a),
    b * a + under[2] * (1 - a),
    1,
  ];
  const opacityOf = (element) => {
    let all = 1;
    for (let each = element; each; each = each.parentElement)
      all *= Number(getComputedStyle(each).opacity);
    return all;
  };
  const light = (color) => {
    const [r, g, b] = color.map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratioOf = (one, two) => {
    const [high, low] = [light(one), light(two)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };
  const hex = (color) =>
    `#${color
      .slice(0, 3)
      .map((v) => Math.round(v).toString(16).padStart(2, "0"))
      .join("")}`;

  function backgroundAt(element, x, y) {
    const stack = document.elementsFromPoint(x, y);
    const from = stack.findIndex((each) => each === element || each.contains(element));
    if (from === -1) return undefined;
    // Something else covers the text, such as a sheet or the tab bar.
    if (
      stack
        .slice(0, from)
        .some(
          (each) =>
            !element.contains(each) && rgba(getComputedStyle(each).backgroundColor)[3] > 0.5,
        )
    )
      return undefined;
    const layers = [];
    let hasPicture = false;
    for (const each of stack.slice(from)) {
      const style = getComputedStyle(each);
      if (each.tagName === "IMG" || style.backgroundImage !== "none") hasPicture = true;
      const [r, g, b, a] = rgba(style.backgroundColor);
      const alpha = a * opacityOf(each);
      if (alpha > 0) layers.push([r, g, b, alpha]);
      if (alpha > 0.995) break;
    }
    return {
      color: layers.reduceRight((under, layer) => over(layer, under), [255, 255, 255, 1]),
      hasPicture,
    };
  }

  const found = [];
  const look = (element, box, kind, text, paint) => {
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2;
    if (
      box.width < 2 ||
      box.height < 2 ||
      x < 0 ||
      y < 0 ||
      x > innerWidth ||
      y > innerHeight ||
      !__h.isShown(element)
    )
      return;
    const under = backgroundAt(element, x, y);
    if (!under) return;
    const [r, g, b, a] = rgba(paint);
    if (a * opacityOf(element) < 0.02) return;
    const front = over([r, g, b, a * opacityOf(element)], under.color);
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const needed = kind === "icon" || isLarge ? 3 : 4.5;
    const ratio = Math.floor(ratioOf(front, under.color) * 100) / 100;
    found.push({
      kind,
      text: text.slice(0, 60),
      ratio,
      needed,
      front: hex(front),
      under: hex(under.color),
      hasPicture: under.hasPicture,
      isDisabled: Boolean(element.closest(":disabled,[aria-disabled=true]")),
      at: `${element.tagName.toLowerCase()}.${(element.getAttribute("class") ?? "").split(" ").slice(0, 3).join(".")}`,
    });
  };

  const root = __h.scopeOf();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = __h.clean(walker.currentNode.data);
    const element = walker.currentNode.parentElement;
    if (!text || /^(SCRIPT|STYLE|OPTION)$/.test(element.tagName)) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    look(
      element,
      range.getClientRects()[0] ?? { width: 0 },
      "text",
      text,
      element instanceof SVGElement
        ? getComputedStyle(element).fill
        : getComputedStyle(element).color,
    );
  }
  for (const field of root.querySelectorAll("input:not([type=file]),textarea,select")) {
    const isHint = field.value === "" && field.placeholder;
    if (field.value || isHint)
      look(
        field,
        field.getBoundingClientRect(),
        isHint ? "placeholder" : "text",
        field.value || field.placeholder,
        getComputedStyle(field, isHint ? "::placeholder" : null).color,
      );
  }
  for (const icon of root.querySelectorAll("svg.lucide")) {
    look(
      icon,
      icon.getBoundingClientRect(),
      "icon",
      __h.namesOf(icon.closest(__h.targets) ?? icon.parentElement)[0] ?? "",
      getComputedStyle(icon).stroke,
    );
  }
  // A control is seen by its border or by its fill, whichever stands out more from what is outside.
  for (const control of root.querySelectorAll(
    "input:not([type=file]),textarea,[role=switch],[role=checkbox],button,div:has(> input)",
  )) {
    const style = getComputedStyle(control);
    const box = control.getBoundingClientRect();
    const hasBorder =
      ["Top", "Right", "Bottom", "Left"].every(
        (side) => parseFloat(style[`border${side}Width`]) > 0,
      ) && rgba(style.borderTopColor)[3] > 0.02;
    const isField = !control.matches("button:not([role=switch])");
    if (
      (!isField && !hasBorder) ||
      box.top < 3 ||
      box.bottom > innerHeight ||
      opacityOf(control) < 0.02 ||
      !__h.isShown(control)
    )
      continue;
    const outside = backgroundAt(control.parentElement, box.left + box.width / 2, box.top - 2);
    if (!outside || (!hasBorder && rgba(style.backgroundColor)[3] < 0.02)) continue;
    const fill = over(rgba(style.backgroundColor), outside.color);
    const edge = hasBorder ? over(rgba(style.borderTopColor), fill) : fill;
    const best = ratioOf(edge, outside.color) >= ratioOf(fill, outside.color) ? edge : fill;
    found.push({
      kind: "edge",
      text: (__h.namesOf(control)[0] ?? control.value ?? "").slice(0, 60),
      ratio: Math.floor(ratioOf(best, outside.color) * 100) / 100,
      needed: 3,
      front: hex(best),
      under: hex(outside.color),
      hasPicture: outside.hasPicture,
      isDisabled: Boolean(control.closest(":disabled,[aria-disabled=true]")),
      at: `${control.tagName.toLowerCase()}.${(control.getAttribute("class") ?? "").split(" ").slice(0, 3).join(".")}`,
    });
  }
  free.remove();
  return found;
}

export async function contrast({ overScreens, worktree, isAll }) {
  const rows = new Map();
  await overScreens(worktree, async (job) => {
    await grow(job.tab, job.opened, job);
    for (const each of await job.tab.evaluate(`(${measure})()`)) {
      const isLow = each.ratio < each.needed;
      if (!isAll && !isLow) continue;
      const { platform, scheme, appearance, theme } = job.variant;
      const mark = [
        isLow ? (each.isDisabled ? "disabled" : "LOW") : "ok",
        each.hasPicture ? "over a picture, check by eye" : "",
      ]
        .filter(Boolean)
        .join(", ");
      const key = [
        platform,
        scheme,
        appearance,
        theme,
        each.kind,
        each.front,
        each.under,
        each.needed,
        each.at,
      ].join("|");
      const row = rows.get(key) ?? {
        ...each,
        mark,
        variant: [platform, scheme, appearance, theme].join("-"),
        names: new Set(),
        texts: new Set(),
      };
      row.names.add(nameOf(job.screen, job.variant).split("__")[0]);
      row.texts.add(each.text);
      rows.set(key, row);
    }
  });
  for (const { ratio, needed, kind, front, under, variant, names, texts, mark, at } of [
    ...rows.values(),
  ].sort((a, b) => a.ratio - b.ratio)) {
    const screens = [...names];
    console.log(
      `${ratio.toFixed(2)} (needs ${needed}) ${kind} ${front} on ${under} [${mark}] ${variant} «${[...texts].slice(0, 2).join("», «")}» in ${screens.slice(0, 4).join(", ")}${screens.length > 4 ? ` +${screens.length - 4}` : ""} ${at}`,
    );
  }
}
