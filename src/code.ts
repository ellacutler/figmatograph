import { GraphBuilder } from './graph/GraphBuilder';
import { XMLPromptFormatter } from './prompt/XMLPromptFormatter';

// Show the UI with minimal initial height (will resize based on content)
figma.showUI(__html__, { width: 450, height: 150 });

// Handle messages from the UI
figma.ui.onmessage = (msg: { type: string; height?: number }) => {
  if (msg.type === 'close') {
    figma.closePlugin();
  } else if (msg.type === 'resize' && msg.height) {
    figma.ui.resize(450, msg.height);
  }
};

// Process the current selection
function processSelection(): void {
  const selection = figma.currentPage.selection;

  if (selection.length === 0) {
    figma.ui.postMessage({
      type: 'error',
      message: 'Please select some elements to export.',
    });
    return;
  }

  try {
    // Build graph from selection
    const builder = new GraphBuilder();
    const components = builder.build(selection);

    if (components.length === 0) {
      figma.ui.postMessage({
        type: 'error',
        message: 'No exportable elements found in selection. Select shapes, sticky notes, or text with connectors.',
      });
      return;
    }

    // Format as XML
    const formatter = new XMLPromptFormatter();
    const output = formatter.format(components);

    // Count totals
    const nodeCount = components.reduce((sum, c) => sum + c.nodes.length, 0);
    const edgeCount = components.reduce((sum, c) => sum + c.edges.length, 0);

    // Send to UI
    figma.ui.postMessage({
      type: 'output',
      content: output,
      componentCount: components.length,
      nodeCount,
      edgeCount,
    });
  } catch (error) {
    figma.ui.postMessage({
      type: 'error',
      message: `Error processing selection: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });
  }
}

// Run on plugin start
processSelection();

// Re-run when selection changes
figma.on('selectionchange', () => {
  processSelection();
});
