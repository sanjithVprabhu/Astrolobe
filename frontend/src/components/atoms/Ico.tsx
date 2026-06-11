import type { ReactElement, Ref } from "react";

/**
 * The full set of icon names exported by `Ico`. Every name in this
 * union renders a 24×24, stroke-only inline SVG that picks up
 * `currentColor`.
 *
 * Source: `components.md` §9 (the JSX `SA.Ico` registry).
 */
export type IconName =
  | "search"
  | "chev_r"
  | "chev_d"
  | "chev_u_d"
  | "check"
  | "x"
  | "copy"
  | "alert"
  | "play"
  | "arrow_r"
  | "arrow_l"
  | "plus"
  | "minus"
  | "db"
  | "cluster"
  | "thread"
  | "schema"
  | "files"
  | "branch"
  | "settings"
  | "pause"
  | "link"
  | "home"
  | "bolt"
  | "shield"
  | "key"
  | "card"
  | "graph"
  | "user"
  | "users"
  | "globe"
  | "lock"
  | "clock"
  | "bell"
  | "upload"
  | "download"
  | "pulse"
  | "layers"
  | "flow"
  | "bug"
  | "refresh"
  | "ext"
  | "more"
  | "filter"
  | "star"
  | "flag"
  | "eye"
  | "history";

export interface IcoProps {
  name: IconName;
  size?: number;
  className?: string;
  title?: string;
  ref?: Ref<SVGSVGElement>;
}

/**
 * Ico — the shared stroke-only icon set. Every icon is rendered as
 * an inline `<svg>` on a 24×24 viewBox, with `stroke="currentColor"`,
 * `strokeWidth=1.6`, round caps/joins, and `fill="none"`.
 *
 * Per §9 of components.md:
 *   - Default rendered size: 16px (the `.as-ico` base width).
 *   - Stroke is `currentColor`, so wrapping the icon in any text
 *     color is enough to recolor it.
 *   - `size` overrides the rendered box; the viewBox stays 24×24
 *     so all icons share the same optical scale.
 */
export function Ico({
  name,
  size = 16,
  className,
  title,
  ref,
}: IcoProps): ReactElement {
  return (
    <svg
      ref={ref}
      className={["as-ico", className].filter(Boolean).join(" ")}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {iconPath(name)}
    </svg>
  );
}

/**
 * Switch over icon names → the inner SVG geometry. Wrapped in a
 * fragment so the outer `<svg>` can be shared.
 */
function iconPath(name: IconName): ReactElement {
  switch (name) {
    case "search":
      return (
        <>
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15 L20 20" />
        </>
      );

    case "chev_r":
      return <path d="M9 5 L16 12 L9 19" />;

    case "chev_d":
      return <path d="M5 9 L12 16 L19 9" />;

    case "chev_u_d":
      return (
        <>
          <path d="M7 8 L12 3 L17 8" />
          <path d="M7 16 L12 21 L17 16" />
        </>
      );

    case "check":
      return <path d="M4 12 L10 18 L20 6" />;

    case "x":
      return (
        <>
          <path d="M6 6 L18 18" />
          <path d="M18 6 L6 18" />
        </>
      );

    case "copy":
      return (
        <>
          <rect x="8" y="8" width="12" height="12" rx="1.5" />
          <path d="M16 8 V5 a1.5 1.5 0 0 0 -1.5 -1.5 H5.5 A1.5 1.5 0 0 0 4 5 v9 a1.5 1.5 0 0 0 1.5 1.5 H8" />
        </>
      );

    case "alert":
      return (
        <>
          <path d="M12 3 L22 20 H2 Z" />
          <path d="M12 10 V14" />
          <circle cx="12" cy="17" r="0.6" fill="currentColor" stroke="none" />
        </>
      );

    case "play":
      return <path d="M8 5 V19 L19 12 Z" />;

    case "arrow_r":
      return (
        <>
          <path d="M4 12 H20" />
          <path d="M14 6 L20 12 L14 18" />
        </>
      );

    case "arrow_l":
      return (
        <>
          <path d="M20 12 H4" />
          <path d="M10 6 L4 12 L10 18" />
        </>
      );

    case "plus":
      return (
        <>
          <path d="M12 5 V19" />
          <path d="M5 12 H19" />
        </>
      );

    case "minus":
      return <path d="M5 12 H19" />;

    case "db":
      return (
        <>
          <ellipse cx="12" cy="5" rx="8" ry="2.5" />
          <path d="M4 5 V19 a8 2.5 0 0 0 16 0 V5" />
          <path d="M4 12 a8 2.5 0 0 0 16 0" />
        </>
      );

    case "cluster":
      return (
        <>
          <circle cx="6" cy="6" r="2" />
          <circle cx="18" cy="6" r="2" />
          <circle cx="6" cy="18" r="2" />
          <circle cx="18" cy="18" r="2" />
          <circle cx="12" cy="12" r="2" />
          <path d="M7.4 7.4 L10.6 10.6" />
          <path d="M16.6 7.4 L13.4 10.6" />
          <path d="M7.4 16.6 L10.6 13.4" />
          <path d="M16.6 16.6 L13.4 13.4" />
        </>
      );

    case "thread":
      return (
        <>
          <path d="M4 6 H20" />
          <path d="M4 12 H20" />
          <path d="M4 18 H14" />
        </>
      );

    case "schema":
      return (
        <>
          <rect x="3" y="3" width="6" height="5" rx="1" />
          <rect x="15" y="3" width="6" height="5" rx="1" />
          <rect x="9" y="16" width="6" height="5" rx="1" />
          <path d="M6 8 V11 a2 2 0 0 0 2 2 H10" />
          <path d="M18 8 V11 a2 2 0 0 1 -2 2 H14" />
          <path d="M12 13 V16" />
        </>
      );

    case "files":
      return (
        <>
          <path d="M3 7 a1.5 1.5 0 0 1 1.5 -1.5 H9 l2 2 H17 a1.5 1.5 0 0 1 1.5 1.5 V17 a1.5 1.5 0 0 1 -1.5 1.5 H4.5 A1.5 1.5 0 0 1 3 17 Z" />
          <path d="M7 11 H19 a1.5 1.5 0 0 1 1.5 1.5 V20 a1.5 1.5 0 0 1 -1.5 1.5 H8.5 A1.5 1.5 0 0 1 7 20 Z" />
        </>
      );

    case "branch":
      return (
        <>
          <circle cx="6" cy="5" r="2" />
          <circle cx="6" cy="19" r="2" />
          <circle cx="18" cy="9" r="2" />
          <path d="M6 7 V17" />
          <path d="M6 12 a4 4 0 0 0 4 4 H16" />
        </>
      );

    case "settings":
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2 V5" />
          <path d="M12 19 V22" />
          <path d="M2 12 H5" />
          <path d="M19 12 H22" />
          <path d="M5 5 L7 7" />
          <path d="M17 17 L19 19" />
          <path d="M5 19 L7 17" />
          <path d="M17 7 L19 5" />
        </>
      );

    case "pause":
      return (
        <>
          <path d="M9 5 V19" />
          <path d="M15 5 V19" />
        </>
      );

    case "link":
      return (
        <>
          <path d="M10 14 a4 4 0 0 0 5.7 0 L18 11.7 a4 4 0 0 0 -5.7 -5.7 L11 7.4" />
          <path d="M14 10 a4 4 0 0 0 -5.7 0 L6 12.3 a4 4 0 0 0 5.7 5.7 L13 16.6" />
        </>
      );

    case "home":
      return (
        <>
          <path d="M4 11 L12 3 L20 11" />
          <path d="M6 10 V20 H18 V10" />
          <path d="M10 20 V14 H14 V20" />
        </>
      );

    case "bolt":
      return <path d="M13 2 L4 14 H11 L10 22 L20 10 H13 Z" />;

    case "shield":
      return <path d="M12 3 L20 6 V12 a8 9 0 0 1 -8 9 a8 9 0 0 1 -8 -9 V6 Z" />;

    case "key":
      return (
        <>
          <circle cx="8" cy="12" r="4" />
          <path d="M12 12 H21" />
          <path d="M17 12 V16" />
          <path d="M21 12 V15" />
        </>
      );

    case "card":
      return (
        <>
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <path d="M3 10 H21" />
          <path d="M7 15 H11" />
        </>
      );

    case "graph":
      return (
        <>
          <path d="M4 20 V4" />
          <path d="M4 20 H20" />
          <path d="M7 16 L11 12 L15 14 L20 7" />
        </>
      );

    case "user":
      return (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21 a8 8 0 0 1 16 0" />
        </>
      );

    case "users":
      return (
        <>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M3 20 a6 6 0 0 1 12 0" />
          <circle cx="17" cy="9" r="3" />
          <path d="M14 14 a5 5 0 0 1 7 4" />
        </>
      );

    case "globe":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12 H21" />
          <path d="M12 3 a14 9 0 0 1 0 18 a14 9 0 0 1 0 -18" />
        </>
      );

    case "lock":
      return (
        <>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11 V7 a4 4 0 0 1 8 0 V11" />
        </>
      );

    case "clock":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7 V12 L15.5 14" />
        </>
      );

    case "bell":
      return (
        <>
          <path d="M6 17 V11 a6 6 0 0 1 12 0 V17 L20 19 H4 Z" />
          <path d="M10 21 a2 2 0 0 0 4 0" />
        </>
      );

    case "upload":
      return (
        <>
          <path d="M12 4 V16" />
          <path d="M7 9 L12 4 L17 9" />
          <path d="M4 20 H20" />
        </>
      );

    case "download":
      return (
        <>
          <path d="M12 4 V16" />
          <path d="M7 11 L12 16 L17 11" />
          <path d="M4 20 H20" />
        </>
      );

    case "pulse":
      return (
        <path d="M3 12 H7 L10 5 L14 19 L17 12 H21" />
      );

    case "layers":
      return (
        <>
          <path d="M12 3 L21 8 L12 13 L3 8 Z" />
          <path d="M3 12 L12 17 L21 12" />
          <path d="M3 16 L12 21 L21 16" />
        </>
      );

    case "flow":
      return (
        <>
          <circle cx="5" cy="6" r="2" />
          <circle cx="19" cy="6" r="2" />
          <circle cx="12" cy="18" r="2" />
          <path d="M6 8 L11 16" />
          <path d="M18 8 L13 16" />
        </>
      );

    case "bug":
      return (
        <>
          <rect x="7" y="8" width="10" height="11" rx="5" />
          <path d="M9 8 V6 a3 3 0 0 1 6 0 V8" />
          <path d="M3 13 H7" />
          <path d="M17 13 H21" />
          <path d="M3 18 H7" />
          <path d="M17 18 H21" />
        </>
      );

    case "refresh":
      return (
        <>
          <path d="M4 12 a8 8 0 0 1 14 -5" />
          <path d="M18 3 V7 H14" />
          <path d="M20 12 a8 8 0 0 1 -14 5" />
          <path d="M6 21 V17 H10" />
        </>
      );

    case "ext":
      return (
        <>
          <path d="M14 4 H20 V10" />
          <path d="M20 4 L11 13" />
          <path d="M20 14 V19 a1 1 0 0 1 -1 1 H5 a1 1 0 0 1 -1 -1 V5 a1 1 0 0 1 1 -1 H10" />
        </>
      );

    case "more":
      return (
        <>
          <circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </>
      );

    case "filter":
      return (
        <path d="M3 5 H21 L14 13 V20 L10 18 V13 Z" />
      );

    case "star":
      return (
        <path d="M12 3 L14.5 9 L21 9.7 L16 14 L17.5 20.5 L12 17 L6.5 20.5 L8 14 L3 9.7 L9.5 9 Z" />
      );

    case "flag":
      return (
        <>
          <path d="M5 21 V4" />
          <path d="M5 4 H17 L14 8 L17 12 H5" />
        </>
      );

    case "eye":
      return (
        <>
          <path d="M2 12 a10 7 0 0 1 20 0 a10 7 0 0 1 -20 0" />
          <circle cx="12" cy="12" r="3" />
        </>
      );

    case "history":
      return (
        <>
          <path d="M3 12 a9 9 0 1 0 3 -6.7" />
          <path d="M3 4 V8 H7" />
          <path d="M12 7 V12 L15.5 14" />
        </>
      );
  }
}

export default Ico;
