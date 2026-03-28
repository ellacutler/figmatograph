import { ConnectedComponentData, ExportOptions, IPromptFormatter } from '../types';

/**
 * Abstract base class for formatting graph data into prompt-friendly output.
 * Extend this class to create new output formats (XML, Markdown, JSON, etc.)
 */
export abstract class PromptFormatter implements IPromptFormatter {
  /**
   * Format connected components into a string output.
   * @param components - The connected components to format
   * @param options - Export configuration options
   * @returns Formatted string ready for LLM consumption
   */
  abstract format(components: ConnectedComponentData[], options?: ExportOptions): string;

  /**
   * Escape special characters for the output format.
   * Override in subclasses for format-specific escaping.
   */
  protected escapeText(text: string): string {
    return text;
  }

  /**
   * Get a human-readable name for the format.
   */
  abstract get formatName(): string;
}
