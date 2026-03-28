import { ConnectedComponentData, ExportOptions, GraphNode, GraphEdge } from '../types';
import { PromptFormatter } from './PromptFormatter';

const MAX_ID_LENGTH = 20;

/**
 * Formats graph data as XML for LLM consumption.
 * Produces structured, readable output that models can parse easily.
 */
export class XMLPromptFormatter extends PromptFormatter {
  private idMap: Map<string, string> = new Map();

  get formatName(): string {
    return 'XML';
  }

  format(components: ConnectedComponentData[], options: ExportOptions = {}): string {
    // Build readable ID map for all nodes
    this.idMap = this.buildIdMap(components);

    const lines: string[] = [];
    lines.push('<diagram>');

    for (const component of components) {
      lines.push(`  <component id="${component.id}">`);
      lines.push('    <flow>');

      // Build adjacency info for ordering
      const orderedOutput = this.buildOrderedOutput(component);
      lines.push(...orderedOutput.map(line => '      ' + line));

      lines.push('    </flow>');
      lines.push('  </component>');
    }

    lines.push('</diagram>');
    return lines.join('\n');
  }

  /**
   * Build a mapping from original node IDs to human-readable IDs.
   */
  private buildIdMap(components: ConnectedComponentData[]): Map<string, string> {
    const map = new Map<string, string>();
    const usedIds = new Map<string, number>(); // Track usage count for collision handling
    let emptyCounter = 1;

    for (const component of components) {
      for (const node of component.nodes) {
        let baseId = this.generateReadableId(node.text);

        // Handle empty text
        if (!baseId) {
          baseId = `node-${emptyCounter++}`;
        }

        // Handle collisions
        const count = usedIds.get(baseId) || 0;
        usedIds.set(baseId, count + 1);

        const finalId = count === 0 ? baseId : `${baseId}-${count + 1}`;
        map.set(node.id, finalId);
      }
    }

    return map;
  }

  /**
   * Generate a readable ID from node text.
   * Converts to lowercase, replaces special chars with hyphens, truncates to ~20 chars.
   */
  private generateReadableId(text: string): string {
    // Convert to lowercase and replace non-alphanumeric chars with hyphens
    let id = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens

    // Truncate at word boundary if too long
    if (id.length > MAX_ID_LENGTH) {
      const truncated = id.substring(0, MAX_ID_LENGTH);
      const lastHyphen = truncated.lastIndexOf('-');
      if (lastHyphen > MAX_ID_LENGTH / 2) {
        id = truncated.substring(0, lastHyphen);
      } else {
        id = truncated.replace(/-+$/, '');
      }
    }

    return id;
  }

  /**
   * Get the readable ID for an original node ID.
   */
  private getReadableId(originalId: string): string {
    return this.idMap.get(originalId) || originalId;
  }

  /**
   * Build output in flow order, interleaving nodes and edges.
   */
  private buildOrderedOutput(component: ConnectedComponentData): string[] {
    const lines: string[] = [];
    const nodeMap = new Map(component.nodes.map(n => [n.id, n]));
    const edgesBySource = new Map<string, GraphEdge[]>();

    for (const edge of component.edges) {
      const edges = edgesBySource.get(edge.sourceId) || [];
      edges.push(edge);
      edgesBySource.set(edge.sourceId, edges);
    }

    // Find root nodes (no incoming edges)
    const hasIncoming = new Set(component.edges.map(e => e.targetId));
    const roots = component.nodes.filter(n => !hasIncoming.has(n.id));

    // If no clear roots (cycle or single node), start with first node
    const startNodes = roots.length > 0 ? roots : component.nodes.slice(0, 1);

    const visited = new Set<string>();
    const visitedEdges = new Set<string>();

    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const node = nodeMap.get(nodeId);
      if (node) {
        lines.push(this.formatNode(node));
      }

      const outEdges = edgesBySource.get(nodeId) || [];
      for (const edge of outEdges) {
        if (!visitedEdges.has(edge.id)) {
          visitedEdges.add(edge.id);
          lines.push(this.formatEdge(edge));
          visit(edge.targetId);
        }
      }
    };

    // Visit from each start node
    for (const start of startNodes) {
      visit(start.id);
    }

    // Add any remaining unvisited nodes (disconnected within component shouldn't happen, but just in case)
    for (const node of component.nodes) {
      if (!visited.has(node.id)) {
        lines.push(this.formatNode(node));
      }
    }

    return lines;
  }

  private formatNode(node: GraphNode): string {
    const readableId = this.getReadableId(node.id);
    const escapedText = this.escapeText(node.text);
    return `<node id="${readableId}" type="${node.type}">${escapedText}</node>`;
  }

  private formatEdge(edge: GraphEdge): string {
    const fromId = this.getReadableId(edge.sourceId);
    const toId = this.getReadableId(edge.targetId);

    // Only include direction attribute if there are arrows
    if (edge.direction && edge.direction !== 'none') {
      return `<edge from="${fromId}" to="${toId}" direction="${edge.direction}" />`;
    }
    return `<edge from="${fromId}" to="${toId}" />`;
  }

  protected escapeText(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
