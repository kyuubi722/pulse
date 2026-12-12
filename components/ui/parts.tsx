import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { Icon } from "./Icon";

// Screen title and subtitle (Tonight, Inbox, Profile, organizer screens).
export function ScreenTitle({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="ui-titlebox">
      <h1 className="ui-title">
        {title}
        {children}
      </h1>
      {sub ? <p className="ui-subtitle">{sub}</p> : null}
    </div>
  );
}

// Section heading row: h2 on the left, an optional action ("See all", "Follow all", "Go to Live") on the right.
export function SectionHeader({ title, action, id }: { title: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="ui-section">
      <h2 className="ui-section__h" id={id}>
        {title}
      </h2>
      {action}
    </div>
  );
}

// Toggle chip: 44 px pill; pressed is light.
export function Chip({ pressed, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return <button type="button" aria-pressed={pressed} className={className ? `ui-chip ${className}` : "ui-chip"} {...rest} />;
}

// Small status tag: Presale, Tonight, Open, Draft.
export function Tag({ tone = "default", children }: { tone?: "default" | "accent" | "info" | "ember"; children: ReactNode }) {
  return <span className={tone === "default" ? "ui-tag" : `ui-tag ui-tag--${tone}`}>{children}</span>;
}

// Letter avatar for artists and people (no photos in the app's data for most rows).
export function Avatar({ name, size = 44, live = false, photo }: { name: string; size?: 32 | 44 | 60; live?: boolean; photo?: string }) {
  const letter = name.trim().charAt(0) || "?";
  const font = size === 60 ? 22 : size === 44 ? 17 : 13;
  return (
    <span aria-hidden="true" className={live ? "ui-avatar ui-avatar--live" : "ui-avatar"} style={{ width: size, height: size, fontSize: font }}>
      {photo ? <img src={photo} alt="" className="ui-avatar__img" loading="lazy" /> : letter}
    </span>
  );
}

// Search field with the magnifier inside; the label is for screen readers.
export function SearchField({ id, label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string }) {
  return (
    <div className="ui-search">
      <label className="sr" htmlFor={id}>
        {label}
      </label>
      <span className="ui-search__icon">
        <Icon name="search" size={20} />
      </span>
      <input id={id} type="search" className="ui-search__input" {...rest} />
    </div>
  );
}

// Chevron at the end of a tappable row.
export function RowChevron() {
  return (
    <span className="ui-row__chev">
      <Icon name="chevronRight" size={18} />
    </span>
  );
}
