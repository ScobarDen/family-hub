type ScreenTitleProps = {
  title: string;
  subtitle?: string;
};

export function ScreenTitle({ title, subtitle }: ScreenTitleProps) {
  return (
    <header className="header-bleed mb-(--header-gap) flex flex-col gap-1 bg-header px-5 pt-[calc(var(--safe-area-top)+1.5rem)] pb-5 text-header-foreground">
      {/* The app moves focus here on each new screen, so a screen reader hears where it is; the
          heading is no control, so a browser that rings programmatic focus draws nothing. */}
      <h1
        tabIndex={-1}
        className="font-display text-title tracking-display break-words outline-none"
      >
        {title}
      </h1>
      {subtitle !== undefined && <p className="text-subhead text-header-muted">{subtitle}</p>}
    </header>
  );
}
