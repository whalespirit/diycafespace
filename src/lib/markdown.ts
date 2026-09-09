type MarkdownNode = {
  type?: string;
  children?: MarkdownNode[];
};

/** Remove raw HTML nodes before Astro turns Markdown into page HTML. */
export function stripRawHtml() {
  return (tree: MarkdownNode) => {
    const visit = (node: MarkdownNode) => {
      if (!Array.isArray(node.children)) return;
      node.children = node.children.filter((child) => child.type !== 'html');
      node.children.forEach(visit);
    };

    visit(tree);
  };
}
