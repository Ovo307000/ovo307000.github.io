type Point = readonly [x: number, y: number];
type Rect = readonly [x: number, y: number, width: number, height: number];
type WidthPair<T> = readonly [regular: T, expanded?: T];

export interface ArchitectureNode {
  id: string;
  title: string;
  details: string;
  desktopDetails?: WidthPair<string>;
  expandedMobileDetails?: string;
  tooltip: string;
  service?: true;
  entryLabel?: true;
}

export interface ArchitectureLink {
  id: string;
  from: string;
  to: string;
  label: string;
  style?: 'both' | 'dashed-accent' | 'dashed';
}

interface ArchitectureRoute {
  points: WidthPair<readonly Point[]>;
  label?: WidthPair<Rect>;
  caption?: string;
}

export interface ArchitectureLayout {
  height: WidthPair<number>;
  nodes: Record<string, WidthPair<Rect>>;
  groups: readonly { title: string; position: WidthPair<Point> }[];
  routes: Record<string, ArchitectureRoute>;
}

export interface ArchitectureDiagram {
  title: string;
  description: string;
  presentation?: 'stacked' | 'flow';
  nodes: readonly ArchitectureNode[];
  connections: readonly ArchitectureLink[];
  desktop: ArchitectureLayout;
  mobile: ArchitectureLayout;
}

export interface ProjectArchitectureData extends ArchitectureDiagram {
  subtitle: string;
  flows: readonly ArchitectureDiagram[];
  note: string;
  revision: string;
}

export const architectureWidths = {
  desktop: [552, 1392],
  mobile: [326, 350],
} as const;

const desktopBreakpoint = 528;
const narrowTextWrapWidth = 320;

function blend(regular: number, expanded: number, amount: number) {
  return regular + (expanded - regular) * amount;
}

export function resolveArchitectureLayout(architecture: ArchitectureDiagram, width: number) {
  const desktop = width >= desktopBreakpoint;
  const layout = desktop ? architecture.desktop : architecture.mobile;
  const [regularWidth, expandedWidth] = desktop ? architectureWidths.desktop : architectureWidths.mobile;
  const horizontal = (width - regularWidth) / (expandedWidth - regularWidth);
  // Keep the full row height until the shorter copy fits the expanded layout.
  const expandedText = width >= (desktop ? 680 : architectureWidths.mobile[1]);
  const vertical = expandedText ? 1 : 0;
  const narrowSpacingRange = architecture.presentation ? 250 : 115;
  const narrowScale = 1 + Math.max(0, narrowTextWrapWidth - width) / narrowSpacingRange;
  const x = (regular: number, expanded = regular) => blend(regular, expanded, horizontal);
  const y = (regular: number, expanded = regular) => blend(regular, expanded, vertical) * narrowScale;

  const point = ([regular, expanded = regular]: WidthPair<Point>) =>
    [x(regular[0], expanded[0]), y(regular[1], expanded[1])] as const;
  const rect = ([regular, expanded = regular]: WidthPair<Rect>) => ({
    left: x(regular[0], expanded[0]), top: y(regular[1], expanded[1]),
    width: x(regular[2], expanded[2]), height: y(regular[3], expanded[3]),
  });
  const route = ([regular, expanded = regular]: ArchitectureRoute['points']) =>
    regular.map((start, index) => point([start, expanded[index]]));
  const details = (node: ArchitectureNode) => {
    if (desktop && node.desktopDetails) {
      const [regular, expanded = regular] = node.desktopDetails;
      return expandedText ? expanded : regular;
    }
    return !desktop && expandedText
      ? node.expandedMobileDetails ?? node.details
      : node.details;
  };
  return { layout, point, rect, route, details, height: y(...layout.height) };
}
