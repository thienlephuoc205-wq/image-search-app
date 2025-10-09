function contentBlocksToMarkdown(outline, sections) {
  const lines = [];
  if (outline) {
    lines.push('<!-- Outline -->');
    lines.push(outline.trim());
    lines.push('');
  }
  sections.forEach((section) => {
    lines.push(section.heading);
    lines.push('');
    lines.push(section.body.trim());
    lines.push('');
  });
  return lines.join('\n').trim();
}

window.MarkdownUtils = {
  contentBlocksToMarkdown,
};
