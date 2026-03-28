import { describe, it, expect } from 'vitest';
import { XMLPromptFormatter } from '../prompt/XMLPromptFormatter';
import { ConnectedComponentData } from '../types';

describe('XMLPromptFormatter', () => {
  const formatter = new XMLPromptFormatter();

  it('should have XML as format name', () => {
    expect(formatter.formatName).toBe('XML');
  });

  describe('format', () => {
    it('should format a single component with one node using readable ID', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'orig-123', text: 'Hello World', type: 'shape', position: { x: 0, y: 0 } },
          ],
          edges: [],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('<diagram>');
      expect(output).toContain('</diagram>');
      expect(output).toContain('<component id="1">');
      expect(output).toContain('<node id="hello-world" type="shape">Hello World</node>');
    });

    it('should format a linear flow with readable IDs in edges', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'orig-1', text: 'Start Here', type: 'shape', position: { x: 0, y: 0 } },
            { id: 'orig-2', text: 'End Point', type: 'shape', position: { x: 100, y: 0 } },
          ],
          edges: [{ id: 'e1', sourceId: 'orig-1', targetId: 'orig-2', direction: 'forward' }],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('<node id="start-here" type="shape">Start Here</node>');
      expect(output).toContain('<edge from="start-here" to="end-point" direction="forward" />');
      expect(output).toContain('<node id="end-point" type="shape">End Point</node>');
    });

    it('should output direction attribute for directed edges', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'a', text: 'A', type: 'shape', position: { x: 0, y: 0 } },
            { id: 'b', text: 'B', type: 'shape', position: { x: 100, y: 0 } },
          ],
          edges: [{ id: 'e1', sourceId: 'a', targetId: 'b', direction: 'both' }],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('direction="both"');
    });

    it('should omit direction attribute for undirected edges', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'a', text: 'A', type: 'shape', position: { x: 0, y: 0 } },
            { id: 'b', text: 'B', type: 'shape', position: { x: 100, y: 0 } },
          ],
          edges: [{ id: 'e1', sourceId: 'a', targetId: 'b', direction: 'none' }],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('<edge from="a" to="b" />');
      expect(output).not.toContain('direction=');
    });

    it('should handle multiple components with readable IDs', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [{ id: 'x1', text: 'First Item', type: 'shape', position: { x: 0, y: 0 } }],
          edges: [],
        },
        {
          id: 2,
          nodes: [{ id: 'x2', text: 'Second Item', type: 'sticky', position: { x: 0, y: 0 } }],
          edges: [],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('<component id="1">');
      expect(output).toContain('<component id="2">');
      expect(output).toContain('id="first-item"');
      expect(output).toContain('id="second-item"');
      expect(output).toContain('type="shape"');
      expect(output).toContain('type="sticky"');
    });

    it('should escape XML special characters', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'a', text: '<script>alert("xss")</script>', type: 'text', position: { x: 0, y: 0 } },
          ],
          edges: [],
        },
      ];

      const output = formatter.format(components);

      expect(output).not.toContain('<script>');
      expect(output).toContain('&lt;script&gt;');
      expect(output).toContain('&quot;xss&quot;');
    });

    it('should escape ampersands', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'a', text: 'Tom & Jerry', type: 'shape', position: { x: 0, y: 0 } },
          ],
          edges: [],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('Tom &amp; Jerry');
    });

    it('should format empty components list', () => {
      const output = formatter.format([]);

      expect(output).toBe('<diagram>\n</diagram>');
    });

    it('should order nodes by flow direction', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'c', text: 'Third Step', type: 'shape', position: { x: 200, y: 0 } },
            { id: 'a', text: 'First Step', type: 'shape', position: { x: 0, y: 0 } },
            { id: 'b', text: 'Second Step', type: 'shape', position: { x: 100, y: 0 } },
          ],
          edges: [
            { id: 'e1', sourceId: 'a', targetId: 'b', direction: 'forward' },
            { id: 'e2', sourceId: 'b', targetId: 'c', direction: 'forward' },
          ],
        },
      ];

      const output = formatter.format(components);
      const lines = output.split('\n');

      // Find indices of nodes in output (using readable IDs)
      const firstIndex = lines.findIndex(l => l.includes('id="first-step"'));
      const secondIndex = lines.findIndex(l => l.includes('id="second-step"'));
      const thirdIndex = lines.findIndex(l => l.includes('id="third-step"'));

      // First should come before Second, Second should come before Third
      expect(firstIndex).toBeLessThan(secondIndex);
      expect(secondIndex).toBeLessThan(thirdIndex);
    });

    it('should handle ID collisions by appending numbers', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'x1', text: 'Start', type: 'shape', position: { x: 0, y: 0 } },
            { id: 'x2', text: 'Start', type: 'shape', position: { x: 100, y: 0 } },
            { id: 'x3', text: 'Start', type: 'shape', position: { x: 200, y: 0 } },
          ],
          edges: [],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('id="start"');
      expect(output).toContain('id="start-2"');
      expect(output).toContain('id="start-3"');
    });

    it('should truncate long text to ~20 chars', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'x1', text: 'This Is A Very Long Text That Should Be Truncated', type: 'shape', position: { x: 0, y: 0 } },
          ],
          edges: [],
        },
      ];

      const output = formatter.format(components);
      const match = output.match(/id="([^"]+)"/);

      expect(match).toBeTruthy();
      expect(match![1].length).toBeLessThanOrEqual(20);
    });

    it('should handle empty text with fallback ID', () => {
      const components: ConnectedComponentData[] = [
        {
          id: 1,
          nodes: [
            { id: 'x1', text: '', type: 'shape', position: { x: 0, y: 0 } },
            { id: 'x2', text: '', type: 'shape', position: { x: 100, y: 0 } },
          ],
          edges: [],
        },
      ];

      const output = formatter.format(components);

      expect(output).toContain('id="node-1"');
      expect(output).toContain('id="node-2"');
    });
  });
});
