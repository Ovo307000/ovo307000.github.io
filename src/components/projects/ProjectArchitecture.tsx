import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BaseEdge, Handle, MarkerType, Position, ReactFlow,
  type Edge, type EdgeProps, type EdgeTypes, type Node, type NodeProps, type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/base.css';
import WarmTooltip, { WarmTooltipGroup } from '../react-bits/WarmTooltip';
import {
  architectureWidths, resolveArchitectureLayout,
  type ArchitectureDiagram, type ArchitectureLink, type ArchitectureNode, type ProjectArchitectureData,
} from './architectureLayout';
import '../../styles/project-architecture.css';

type CardData = Pick<ArchitectureNode, 'title' | 'details' | 'tooltip' | 'service' | 'entryLabel'>;
type Card = Node<CardData, 'architectureCard'>;
type Connection = Edge<{ path: string; style?: ArchitectureLink['style'] }, 'architectureConnection'>;

function DiagramCard({ data }: NodeProps<Card>) {
  if (data.entryLabel) return (
    <div className="project-architecture-label" style={{ width: '100%' }}>
      {data.title}
      <Handle type="source" position={Position.Bottom} isConnectable={false} aria-hidden="true" />
    </div>
  );
  return (
    <div className="project-architecture-node">
      <WarmTooltip content={<span className="project-architecture-tooltip-copy">{data.tooltip}</span>}
        className="project-architecture-trigger">
        <div className="project-architecture-card" data-service={data.service} tabIndex={0}>
          <p className="project-architecture-card-title">{data.title}</p>
          <p className="project-architecture-card-details">{data.details}</p>
        </div>
      </WarmTooltip>
      <Handle type="target" position={Position.Top} isConnectable={false} aria-hidden="true" />
      <Handle type="source" position={Position.Bottom} isConnectable={false} aria-hidden="true" />
    </div>
  );
}

function DiagramEdge({ data, markerStart, markerEnd }: EdgeProps<Connection>) {
  if (!data) return null;
  return <BaseEdge path={data.path} className="project-architecture-edge" data-style={data.style}
    markerStart={markerStart} markerEnd={markerEnd} interactionWidth={0} />;
}

const nodeTypes = { architectureCard: DiagramCard } satisfies NodeTypes;
const edgeTypes = { architectureConnection: DiagramEdge } satisfies EdgeTypes;
const diagramOptions = { hideAttribution: true };

function createGraph(architecture: ArchitectureDiagram, width: number) {
  const resolved = resolveArchitectureLayout(architecture, width);
  const titles = new Map(architecture.nodes.map(({ id, title }) => [id, title]));
  const nodes = architecture.nodes.map((node): Card => {
    const { left, top, width, height } = resolved.rect(resolved.layout.nodes[node.id]);
    return {
      id: node.id, type: 'architectureCard', position: { x: left, y: top }, width, height,
      // Static rendering runs before React Flow can measure the hidden handles.
      handles: [
        { type: 'target', position: Position.Top, x: width / 2, y: 0 },
        { type: 'source', position: Position.Bottom, x: width / 2, y: height },
      ],
      data: { title: node.title, details: resolved.details(node), tooltip: node.tooltip,
        service: node.service, entryLabel: node.entryLabel },
    };
  });
  const connections = architecture.connections.map(connection => {
    const route = resolved.layout.routes[connection.id];
    const label = route.caption ?? connection.label;
    const marker = {
      type: MarkerType.Arrow, width: 12, height: 12,
      color: connection.style === 'dashed' ? 'var(--secondary)' : 'var(--accent)',
    };
    const path = resolved.route(route.points).map(([x, y], index) => [index ? 'L' : 'M', x, y].join(' ')).join(' ');
    const edge: Connection = {
      id: connection.id, type: 'architectureConnection', source: connection.from, target: connection.to,
      data: { path, style: connection.style }, markerEnd: marker,
      markerStart: connection.style === 'both' ? marker : undefined,
      ariaLabel: `${titles.get(connection.from)} ${connection.style === 'both' ? '↔' : '→'} ${titles.get(connection.to)} · ${label}`,
    };
    return { edge, label, position: route.label && resolved.rect(route.label) };
  });
  return {
    nodes,
    edges: connections.map(({ edge }) => edge),
    labels: connections,
    groups: resolved.layout.groups.map(({ title, position }) => ({ title, point: resolved.point(position) })),
    height: resolved.height,
  };
}

export function ProjectArchitecture({ architecture }: { architecture: ProjectArchitectureData }) {
  return (
    <div className="project-architecture-series">
      <Diagram architecture={architecture} />
      {architecture.flows.map(flow => <Diagram architecture={flow} key={flow.title} />)}
    </div>
  );
}

function Diagram({ architecture }: { architecture: ArchitectureDiagram }) {
  const diagramId = useId();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>(architectureWidths.desktop[0]);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const graph = useMemo(() => createGraph(architecture, width), [architecture, width]);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    function measure(width: number) {
      if (width > 0) setWidth(width);
    }
    measure(element.clientWidth);
    setPortalContainer(element.closest('dialog'));
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="project-architecture" ref={container} data-presentation={architecture.presentation}
      style={{ height: graph.height }}
      role="group" aria-label={architecture.title} aria-description={architecture.description}>
      <WarmTooltipGroup portalContainer={portalContainer}>
        <ReactFlow id={diagramId} nodes={graph.nodes} edges={graph.edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
          width={width} height={graph.height} proOptions={diagramOptions}
          nodesDraggable={false} nodesConnectable={false} nodesFocusable={false} edgesFocusable={false}
          elementsSelectable={false} disableKeyboardA11y panOnDrag={false} preventScrolling={false}
          zoomOnScroll={false} zoomOnDoubleClick={false} zoomOnPinch={false}
          zoomActivationKeyCode={null} panActivationKeyCode={null} deleteKeyCode={null} />
      </WarmTooltipGroup>
      <div className="project-architecture-annotations" aria-hidden="true">
        {architecture.presentation === 'flow' && (
          <span className="project-architecture-group" style={{ left: 0, top: 0 }}>{architecture.title}</span>
        )}
        {graph.groups.map(({ title, point: [left, top] }) => (
          <span className="project-architecture-group" key={title} style={{ left, top }}>{title}</span>
        ))}
        {graph.labels.map(({ edge, label, position }) => position && (
          <span className="project-architecture-label" key={edge.id} style={position}>{label}</span>
        ))}
      </div>
    </div>
  );
}
