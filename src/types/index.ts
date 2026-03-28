/**
 * Type definitions for FigJam to Prompt plugin
 */

/**
 * Node type descriptor combining color and shape.
 * Examples: "orange-diamond", "yellow-sticky", "blue-ellipse", "text", "section"
 */
export type NodeType = string;

/** Represents a FigJam element in the graph */
export interface GraphNode {
  id: string;
  text: string;
  type: NodeType;
  position: { x: number; y: number };
}

/** Edge direction based on arrow placement */
export type EdgeDirection = 'forward' | 'backward' | 'both' | 'none';

/** Represents a connector between two nodes */
export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  direction: EdgeDirection;
}

/** A group of connected nodes forming a subgraph */
export interface ConnectedComponentData {
  id: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Configuration options for export */
export interface ExportOptions {
  includePositions?: boolean;
  includeIds?: boolean;
}

/** Interface for prompt formatters */
export interface IPromptFormatter {
  format(components: ConnectedComponentData[], options?: ExportOptions): string;
}
