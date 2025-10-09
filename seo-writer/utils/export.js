function downloadFile(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function downloadMarkdown(filename, markdown) {
  downloadFile(filename, markdown, 'text/markdown');
}

function downloadHTML(filename, html) {
  downloadFile(filename, html, 'text/html');
}

window.ExportUtils = {
  downloadMarkdown,
  downloadHTML,
};
