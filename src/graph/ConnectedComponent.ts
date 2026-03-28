import { GraphNode, GraphEdge, ConnectedComponentData } from '../types';

/**
 * Represents a connected component (subgraph) of nodes linked by edges.
 * Provides methods for building and traversing the component.
 */
export class ConnectedComponent {
  private _id: number;
  private _nodes: Map<string, GraphNode> = new Map();
  private _edges: GraphEdge[] = [];
  private _adjacencyList: Map<string, string[]> = new Map();

  constructor(id: number) {
    this._id = id;
  }

  get id(): number {
    return this._id;
  }

  get nodes(): GraphNode[] {
    return Array.from(this._nodes.values());
  }

  get edges(): GraphEdge[] {
    return this._edges;
  }

  /** Add a node to this component */
  addNode(node: GraphNode): void {
    this._nodes.set(node.id, node);
    if (!this._adjacencyList.has(node.id)) {
      this._adjacencyList.set(node.id, []);
    }
  }

  /** Add an edge to this component */
  addEdge(edge: GraphEdge): void {
    this._edges.push(edge);

    // Update adjacency list (directed: source -> target)
    const sourceAdj = this._adjacencyList.get(edge.sourceId) || [];
    sourceAdj.push(edge.targetId);
    this._adjacencyList.set(edge.sourceId, sourceAdj);
  }

  /** Check if a node exists in this component */
  hasNode(nodeId: string): boolean {
    return this._nodes.has(nodeId);
  }

  /** Get a node by ID */
  getNode(nodeId: string): GraphNode | undefined {
    return this._nodes.get(nodeId);
  }

  /** Get nodes that have no incoming edges (potential start nodes) */
  getRootNodes(): GraphNode[] {
    const hasIncoming = new Set<string>();
    for (const edge of this._edges) {
      hasIncoming.add(edge.targetId);
    }
    return this.nodes.filter(node => !hasIncoming.has(node.id));
  }

  /** Get nodes in topological order (for directed flow) */
  getTopologicalOrder(): GraphNode[] {
    const visited = new Set<string>();
    const result: GraphNode[] = [];

    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const neighbors = this._adjacencyList.get(nodeId) || [];
      for (const neighborId of neighbors) {
        visit(neighborId);
      }

      const node = this._nodes.get(nodeId);
      if (node) {
        result.unshift(node);
      }
    };

    // Start from root nodes
    const roots = this.getRootNodes();
    for (const root of roots) {
      visit(root.id);
    }

    // Visit any remaining unvisited nodes (for cycles or isolated nodes)
    for (const node of this.nodes) {
      if (!visited.has(node.id)) {
        visit(node.id);
      }
    }

    return result;
  }

  /** Convert to plain data object */
  toData(): ConnectedComponentData {
    return {
      id: this._id,
      nodes: this.nodes,
      edges: this._edges,
    };
  }
}
