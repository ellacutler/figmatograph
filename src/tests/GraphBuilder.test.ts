import { describe, it, expect } from 'vitest';
import { GraphBuilder } from '../graph/GraphBuilder';

// Mock FigJam node types for testing
const createMockShapeWithText = (
  id: string,
  text: string,
  x = 0,
  y = 0,
  shapeType = 'ROUNDED_RECTANGLE',
  color = { r: 1, g: 0.5, b: 0 } // Orange by default
): any => ({
  id,
  type: 'SHAPE_WITH_TEXT',
  x,
  y,
  text: { characters: text },
  shapeType,
  fills: [{ type: 'SOLID', color }],
});

const createMockStickyNote = (
  id: string,
  text: string,
  x = 0,
  y = 0,
  color = { r: 1, g: 1, b: 0 } // Yellow by default
): any => ({
  id,
  type: 'STICKY',
  x,
  y,
  text: { characters: text },
  fills: [{ type: 'SOLID', color }],
});

const createMockText = (id: string, text: string, x = 0, y = 0): any => ({
  id,
  type: 'TEXT',
  x,
  y,
  characters: text,
});

const createMockConnector = (
  id: string,
  startId: string,
  endId: string,
  startCap = 'NONE',
  endCap = 'ARROW_LINES'  // Default: forward arrow
): any => ({
  id,
  type: 'CONNECTOR',
  connectorStart: { endpointNodeId: startId },
  connectorEnd: { endpointNodeId: endId },
  connectorStartStrokeCap: startCap,
  connectorEndStrokeCap: endCap,
});

const createMockSection = (id: string, name: string, children: any[] = []): any => ({
  id,
  type: 'SECTION',
  x: 0,
  y: 0,
  name,
  children,
});

describe('GraphBuilder', () => {
  describe('extractNodes', () => {
    it('should extract ShapeWithText nodes with color and shape type', () => {
      const builder = new GraphBuilder();
      const selection = [createMockShapeWithText('a', 'Hello', 0, 0, 'DIAMOND', { r: 1, g: 0.5, b: 0 })];

      const nodes = builder.extractNodes(selection);

      expect(nodes).toHaveLength(1);
      expect(nodes[0]).toEqual({
        id: 'a',
        text: 'Hello',
        type: 'orange-diamond',
        position: { x: 0, y: 0 },
      });
    });

    it('should extract StickyNote nodes with color', () => {
      const builder = new GraphBuilder();
      const selection = [createMockStickyNote('b', 'Sticky', 0, 0, { r: 1, g: 1, b: 0 })];

      const nodes = builder.extractNodes(selection);

      expect(nodes).toHaveLength(1);
      expect(nodes[0].type).toBe('yellow-sticky');
      expect(nodes[0].text).toBe('Sticky');
    });

    it('should extract Text nodes', () => {
      const builder = new GraphBuilder();
      const selection = [createMockText('c', 'Plain text')];

      const nodes = builder.extractNodes(selection);

      expect(nodes).toHaveLength(1);
      expect(nodes[0].type).toBe('text');
      expect(nodes[0].text).toBe('Plain text');
    });

    it('should extract nodes from sections recursively', () => {
      const builder = new GraphBuilder();
      const section = createMockSection('sec', 'My Section', [
        createMockShapeWithText('a', 'Inside'),
      ]);

      const nodes = builder.extractNodes([section]);

      expect(nodes).toHaveLength(2); // Section + shape inside
      expect(nodes.map(n => n.id)).toContain('sec');
      expect(nodes.map(n => n.id)).toContain('a');
    });

    it('should ignore unsupported node types', () => {
      const builder = new GraphBuilder();
      const selection = [{ id: 'x', type: 'RECTANGLE', x: 0, y: 0 }];

      const nodes = builder.extractNodes(selection as any);

      expect(nodes).toHaveLength(0);
    });

    it('should handle various colors', () => {
      const builder = new GraphBuilder();
      const selection = [
        createMockShapeWithText('a', 'Red', 0, 0, 'ELLIPSE', { r: 1, g: 0.1, b: 0.1 }),
        createMockShapeWithText('b', 'Blue', 0, 0, 'SQUARE', { r: 0.1, g: 0.1, b: 1 }),
        createMockShapeWithText('c', 'Green', 0, 0, 'DIAMOND', { r: 0.1, g: 1, b: 0.1 }),
      ];

      const nodes = builder.extractNodes(selection);

      expect(nodes[0].type).toBe('red-ellipse');
      expect(nodes[1].type).toBe('blue-square');
      expect(nodes[2].type).toBe('green-diamond');
    });

    it('should handle various shape types', () => {
      const builder = new GraphBuilder();
      const selection = [
        createMockShapeWithText('a', 'A', 0, 0, 'TRIANGLE_UP', { r: 1, g: 0.5, b: 0 }),
        createMockShapeWithText('b', 'B', 0, 0, 'PARALLELOGRAM_RIGHT', { r: 1, g: 0.5, b: 0 }),
      ];

      const nodes = builder.extractNodes(selection);

      expect(nodes[0].type).toBe('orange-triangle-up');
      expect(nodes[1].type).toBe('orange-parallelogram');
    });
  });

  describe('extractEdges', () => {
    it('should extract connectors as edges with forward direction', () => {
      const builder = new GraphBuilder();
      const selection = [createMockConnector('e1', 'a', 'b', 'NONE', 'ARROW_LINES')];

      const edges = builder.extractEdges(selection);

      expect(edges).toHaveLength(1);
      expect(edges[0]).toEqual({
        id: 'e1',
        sourceId: 'a',
        targetId: 'b',
        direction: 'forward',
      });
    });

    it('should detect backward direction', () => {
      const builder = new GraphBuilder();
      const selection = [createMockConnector('e1', 'a', 'b', 'ARROW_EQUILATERAL', 'NONE')];

      const edges = builder.extractEdges(selection);

      expect(edges[0].direction).toBe('backward');
    });

    it('should detect bidirectional edges', () => {
      const builder = new GraphBuilder();
      const selection = [createMockConnector('e1', 'a', 'b', 'ARROW_LINES', 'ARROW_LINES')];

      const edges = builder.extractEdges(selection);

      expect(edges[0].direction).toBe('both');
    });

    it('should detect undirected edges (no arrows)', () => {
      const builder = new GraphBuilder();
      const selection = [createMockConnector('e1', 'a', 'b', 'NONE', 'NONE')];

      const edges = builder.extractEdges(selection);

      expect(edges[0].direction).toBe('none');
    });

    it('should ignore connectors without node endpoints', () => {
      const builder = new GraphBuilder();
      const connector = {
        id: 'e1',
        type: 'CONNECTOR',
        connectorStart: { position: { x: 0, y: 0 } },
        connectorEnd: { endpointNodeId: 'b' },
      };

      const edges = builder.extractEdges([connector] as any);

      expect(edges).toHaveLength(0);
    });
  });

  describe('buildConnectedComponents', () => {
    it('should group connected nodes together', () => {
      const builder = new GraphBuilder();
      builder.extractNodes([
        createMockShapeWithText('a', 'A'),
        createMockShapeWithText('b', 'B'),
        createMockShapeWithText('c', 'C'),
      ]);
      builder.extractEdges([
        createMockConnector('e1', 'a', 'b'),
        createMockConnector('e2', 'b', 'c'),
      ]);

      const components = builder.buildConnectedComponents();

      expect(components).toHaveLength(1);
      expect(components[0].nodes).toHaveLength(3);
      expect(components[0].edges).toHaveLength(2);
    });

    it('should create separate components for disconnected groups', () => {
      const builder = new GraphBuilder();
      builder.extractNodes([
        createMockShapeWithText('a', 'A'),
        createMockShapeWithText('b', 'B'),
        createMockShapeWithText('c', 'C'),
        createMockShapeWithText('d', 'D'),
      ]);
      builder.extractEdges([
        createMockConnector('e1', 'a', 'b'),
        createMockConnector('e2', 'c', 'd'),
      ]);

      const components = builder.buildConnectedComponents();

      expect(components).toHaveLength(2);
      expect(components[0].nodes).toHaveLength(2);
      expect(components[1].nodes).toHaveLength(2);
    });

    it('should create single-node components for orphans', () => {
      const builder = new GraphBuilder();
      builder.extractNodes([
        createMockShapeWithText('a', 'Orphan 1'),
        createMockShapeWithText('b', 'Orphan 2'),
      ]);

      const components = builder.buildConnectedComponents();

      expect(components).toHaveLength(2);
      expect(components[0].nodes).toHaveLength(1);
      expect(components[1].nodes).toHaveLength(1);
    });
  });

  describe('build', () => {
    it('should run full pipeline', () => {
      const builder = new GraphBuilder();
      const selection = [
        createMockShapeWithText('a', 'Start'),
        createMockShapeWithText('b', 'End'),
        createMockConnector('e1', 'a', 'b'),
      ];

      const components = builder.build(selection);

      expect(components).toHaveLength(1);
      expect(components[0].nodes).toHaveLength(2);
      expect(components[0].edges).toHaveLength(1);
    });

    it('should reset state between builds', () => {
      const builder = new GraphBuilder();

      builder.build([createMockShapeWithText('a', 'A')]);
      const components = builder.build([createMockShapeWithText('b', 'B')]);

      expect(components).toHaveLength(1);
      expect(components[0].nodes[0].id).toBe('b');
    });
  });
});
