import { describe, it, expect } from 'vitest';
import { ConnectedComponent } from '../graph/ConnectedComponent';
import { GraphNode, GraphEdge } from '../types';

describe('ConnectedComponent', () => {
  const createNode = (id: string, text: string): GraphNode => ({
    id,
    text,
    type: 'shape',
    position: { x: 0, y: 0 },
  });

  const createEdge = (id: string, sourceId: string, targetId: string): GraphEdge => ({
    id,
    sourceId,
    targetId,
  });

  describe('addNode', () => {
    it('should add a node to the component', () => {
      const component = new ConnectedComponent(1);
      const node = createNode('a', 'Node A');

      component.addNode(node);

      expect(component.nodes).toHaveLength(1);
      expect(component.hasNode('a')).toBe(true);
    });

    it('should allow retrieving nodes by id', () => {
      const component = new ConnectedComponent(1);
      const node = createNode('a', 'Node A');

      component.addNode(node);

      expect(component.getNode('a')).toEqual(node);
      expect(component.getNode('nonexistent')).toBeUndefined();
    });
  });

  describe('addEdge', () => {
    it('should add an edge to the component', () => {
      const component = new ConnectedComponent(1);
      const edge = createEdge('e1', 'a', 'b');

      component.addEdge(edge);

      expect(component.edges).toHaveLength(1);
      expect(component.edges[0]).toEqual(edge);
    });
  });

  describe('getRootNodes', () => {
    it('should return nodes with no incoming edges', () => {
      const component = new ConnectedComponent(1);
      component.addNode(createNode('a', 'A'));
      component.addNode(createNode('b', 'B'));
      component.addNode(createNode('c', 'C'));
      component.addEdge(createEdge('e1', 'a', 'b'));
      component.addEdge(createEdge('e2', 'b', 'c'));

      const roots = component.getRootNodes();

      expect(roots).toHaveLength(1);
      expect(roots[0].id).toBe('a');
    });

    it('should return all nodes if none have incoming edges', () => {
      const component = new ConnectedComponent(1);
      component.addNode(createNode('a', 'A'));
      component.addNode(createNode('b', 'B'));

      const roots = component.getRootNodes();

      expect(roots).toHaveLength(2);
    });
  });

  describe('getTopologicalOrder', () => {
    it('should return nodes in topological order', () => {
      const component = new ConnectedComponent(1);
      component.addNode(createNode('a', 'A'));
      component.addNode(createNode('b', 'B'));
      component.addNode(createNode('c', 'C'));
      component.addEdge(createEdge('e1', 'a', 'b'));
      component.addEdge(createEdge('e2', 'b', 'c'));

      const order = component.getTopologicalOrder();

      expect(order.map(n => n.id)).toEqual(['a', 'b', 'c']);
    });

    it('should handle branching graphs', () => {
      const component = new ConnectedComponent(1);
      component.addNode(createNode('a', 'A'));
      component.addNode(createNode('b', 'B'));
      component.addNode(createNode('c', 'C'));
      component.addEdge(createEdge('e1', 'a', 'b'));
      component.addEdge(createEdge('e2', 'a', 'c'));

      const order = component.getTopologicalOrder();

      expect(order[0].id).toBe('a');
      expect(order.map(n => n.id)).toContain('b');
      expect(order.map(n => n.id)).toContain('c');
    });
  });

  describe('toData', () => {
    it('should convert to plain data object', () => {
      const component = new ConnectedComponent(42);
      const node = createNode('a', 'A');
      const edge = createEdge('e1', 'a', 'b');

      component.addNode(node);
      component.addEdge(edge);

      const data = component.toData();

      expect(data.id).toBe(42);
      expect(data.nodes).toEqual([node]);
      expect(data.edges).toEqual([edge]);
    });
  });
});
