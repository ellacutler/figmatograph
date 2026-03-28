import { GraphNode, GraphEdge, NodeType, EdgeDirection, ConnectedComponentData } from '../types';
import { ConnectedComponent } from './ConnectedComponent';

/**
 * Builds a graph structure from FigJam elements.
 * Extracts nodes and connectors, then groups them into connected components.
 */
export class GraphBuilder {
  private nodes: Map<string, GraphNode> = new Map();
  private edges: GraphEdge[] = [];

  /**
   * Extract nodes from FigJam selection.
   * Handles ShapeWithText, StickyNote, Text, and Section nodes.
   */
  extractNodes(selection: readonly SceneNode[]): GraphNode[] {
    const extractedNodes: GraphNode[] = [];

    const processNode = (node: SceneNode) => {
      const graphNode = this.sceneNodeToGraphNode(node);
      if (graphNode) {
        extractedNodes.push(graphNode);
        this.nodes.set(graphNode.id, graphNode);
      }

      // Recursively process children for frames/sections
      if ('children' in node) {
        for (const child of node.children) {
          processNode(child);
        }
      }
    };

    for (const node of selection) {
      processNode(node);
    }

    return extractedNodes;
  }

  /**
   * Extract edges (connectors) from FigJam selection.
   */
  extractEdges(selection: readonly SceneNode[]): GraphEdge[] {
    const extractedEdges: GraphEdge[] = [];

    const processNode = (node: SceneNode) => {
      if (node.type === 'CONNECTOR') {
        const connector = node as ConnectorNode;
        const edge = this.connectorToEdge(connector);
        if (edge) {
          extractedEdges.push(edge);
          this.edges.push(edge);
        }
      }

      // Recursively process children
      if ('children' in node) {
        for (const child of node.children) {
          processNode(child);
        }
      }
    };

    for (const node of selection) {
      processNode(node);
    }

    return extractedEdges;
  }

  /**
   * Build connected components using union-find algorithm.
   * Each component contains nodes that are linked together.
   */
  buildConnectedComponents(): ConnectedComponentData[] {
    // Union-Find data structure
    const parent: Map<string, string> = new Map();

    const find = (id: string): string => {
      if (!parent.has(id)) {
        parent.set(id, id);
      }
      if (parent.get(id) !== id) {
        parent.set(id, find(parent.get(id)!));
      }
      return parent.get(id)!;
    };

    const union = (id1: string, id2: string): void => {
      const root1 = find(id1);
      const root2 = find(id2);
      if (root1 !== root2) {
        parent.set(root1, root2);
      }
    };

    // Initialize each node as its own component
    for (const nodeId of this.nodes.keys()) {
      find(nodeId);
    }

    // Union nodes connected by edges
    for (const edge of this.edges) {
      if (this.nodes.has(edge.sourceId) && this.nodes.has(edge.targetId)) {
        union(edge.sourceId, edge.targetId);
      }
    }

    // Group nodes by their root
    const componentMap: Map<string, ConnectedComponent> = new Map();
    let componentId = 1;

    for (const [nodeId, node] of this.nodes) {
      const root = find(nodeId);
      if (!componentMap.has(root)) {
        componentMap.set(root, new ConnectedComponent(componentId++));
      }
      componentMap.get(root)!.addNode(node);
    }

    // Add edges to their respective components
    for (const edge of this.edges) {
      const root = find(edge.sourceId);
      const component = componentMap.get(root);
      if (component) {
        component.addEdge(edge);
      }
    }

    return Array.from(componentMap.values()).map(c => c.toData());
  }

  /**
   * Full pipeline: extract nodes, edges, and build components.
   */
  build(selection: readonly SceneNode[]): ConnectedComponentData[] {
    this.reset();
    this.extractNodes(selection);
    this.extractEdges(selection);
    return this.buildConnectedComponents();
  }

  /**
   * Reset builder state for reuse.
   */
  reset(): void {
    this.nodes.clear();
    this.edges = [];
  }

  /**
   * Convert a FigJam SceneNode to a GraphNode.
   */
  private sceneNodeToGraphNode(node: SceneNode): GraphNode | null {
    let text = '';
    let type: NodeType | null = null;

    switch (node.type) {
      case 'SHAPE_WITH_TEXT': {
        const shape = node as ShapeWithTextNode;
        const color = this.extractColor(shape.fills);
        const shapeKind = this.extractShapeKind(shape.shapeType);
        type = color ? `${color}-${shapeKind}` : shapeKind;
        text = shape.text?.characters || '';
        break;
      }
      case 'STICKY': {
        const sticky = node as StickyNode;
        const color = this.extractStickyColor(sticky);
        type = color ? `${color}-sticky` : 'sticky';
        text = sticky.text?.characters || '';
        break;
      }
      case 'TEXT':
        type = 'text';
        text = (node as TextNode).characters || '';
        break;
      case 'SECTION':
        type = 'section';
        text = (node as SectionNode).name || '';
        break;
      default:
        return null;
    }

    return {
      id: node.id,
      text,
      type,
      position: { x: node.x, y: node.y },
    };
  }

  /**
   * Extract color name from fills array.
   */
  private extractColor(fills: readonly Paint[] | PluginAPI['mixed']): string | null {
    // Handle mixed fills or empty/invalid fills
    if (!fills || typeof fills === 'symbol' || !Array.isArray(fills) || fills.length === 0) {
      return null;
    }

    const fill = fills[0];
    if (fill.type !== 'SOLID') {
      return null;
    }

    const { r, g, b } = fill.color;
    return this.rgbToColorName(r, g, b);
  }

  /**
   * Extract color from sticky note.
   */
  private extractStickyColor(sticky: StickyNode): string | null {
    // FigJam stickies use authorVisible color property
    const color = sticky.authorVisible;
    if (!color) {
      return 'yellow'; // Default sticky color
    }
    return null; // Will use fills as fallback
  }

  /**
   * Convert RGB values (0-1) to a color name.
   */
  private rgbToColorName(r: number, g: number, b: number): string {
    // Thresholds for color detection
    const high = 0.7;
    const low = 0.4;

    if (r > high && g > high && b < low) return 'yellow';
    if (r > high && g > low && g < high && b < low) return 'orange';
    if (r > high && g < low && b < low) return 'red';
    if (r < low && g > high && b < low) return 'green';
    if (r < low && g < low && b > high) return 'blue';
    if (r > high && g < low && b > high) return 'purple';
    if (r < low && g > high && b > high) return 'cyan';
    if (Math.abs(r - g) < 0.15 && Math.abs(g - b) < 0.15) {
      if (r > 0.8) return 'white';
      if (r < 0.3) return 'black';
      return 'gray';
    }
    if (r > high && g > low && b > low) return 'pink';

    return 'colored'; // Fallback for unrecognized colors
  }

  /**
   * Convert FigJam shape type to readable name.
   */
  private extractShapeKind(shapeType: ShapeWithTextNode['shapeType']): string {
    const mapping: Record<string, string> = {
      'ROUNDED_RECTANGLE': 'rounded-rect',
      'SQUARE': 'square',
      'ELLIPSE': 'ellipse',
      'DIAMOND': 'diamond',
      'TRIANGLE_UP': 'triangle-up',
      'TRIANGLE_DOWN': 'triangle-down',
      'PARALLELOGRAM_RIGHT': 'parallelogram',
      'PARALLELOGRAM_LEFT': 'parallelogram',
      'ENG_DATABASE': 'database',
      'ENG_QUEUE': 'queue',
      'ENG_FILE': 'file',
      'ENG_FOLDER': 'folder',
    };

    return mapping[shapeType] || shapeType.toLowerCase().replace(/_/g, '-');
  }

  /**
   * Convert a FigJam ConnectorNode to a GraphEdge.
   */
  private connectorToEdge(connector: ConnectorNode): GraphEdge | null {
    const start = connector.connectorStart;
    const end = connector.connectorEnd;

    // Handle endpoint types - we need nodes, not positions
    let sourceId: string | null = null;
    let targetId: string | null = null;

    if ('endpointNodeId' in start && start.endpointNodeId) {
      sourceId = start.endpointNodeId;
    }

    if ('endpointNodeId' in end && end.endpointNodeId) {
      targetId = end.endpointNodeId;
    }

    if (!sourceId || !targetId) {
      return null;
    }

    // Determine direction based on arrow caps
    const direction = this.extractDirection(connector);

    return {
      id: connector.id,
      sourceId,
      targetId,
      direction,
    };
  }

  /**
   * Extract edge direction based on connector arrow caps.
   */
  private extractDirection(connector: ConnectorNode): EdgeDirection {
    const startCap = connector.connectorStartStrokeCap;
    const endCap = connector.connectorEndStrokeCap;

    const hasStartArrow = this.isArrowCap(startCap);
    const hasEndArrow = this.isArrowCap(endCap);

    if (hasStartArrow && hasEndArrow) {
      return 'both';
    } else if (hasEndArrow) {
      return 'forward';
    } else if (hasStartArrow) {
      return 'backward';
    } else {
      return 'none';
    }
  }

  /**
   * Check if a stroke cap is an arrow type.
   */
  private isArrowCap(cap: ConnectorNode['connectorStartStrokeCap']): boolean {
    // Only actual arrow shapes count as directional indicators
    const arrowCaps = [
      'ARROW_LINES',
      'ARROW_EQUILATERAL',
      'TRIANGLE_FILLED',
    ];
    return arrowCaps.includes(cap);
  }
}
