export function extractTitleAndContent(html: string): { title: string; content: string } {
  let title = 'No Title Found';
  let content = '';

  // Extract title from <title> tag
  const titleMatch = html.match(/<title>(.*?)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    title = titleMatch[1].trim();
  }

  // Extract content from common article elements (e.g., <p> tags within main content areas)
  // This is a simplified approach for MVP. A more robust solution would use a DOM parser.
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch && bodyMatch[1]) {
    const bodyContent = bodyMatch[1];

    // Try to find main article content within common tags
    const articleContentMatch = bodyContent.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
                                bodyContent.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
                                bodyContent.match(/<div[^>]*id=["']content["'][^>]*>([\s\S]*?)<\/div>/i) ||
                                bodyContent.match(/<div[^>]*class=["']article-body["'][^>]*>([\s\S]*?)<\/div>/i);

    let textToProcess = bodyContent;
    if (articleContentMatch && articleContentMatch[1]) {
      textToProcess = articleContentMatch[1];
    }

    // Extract text from <p> tags and concatenate
    const pMatches = textToProcess.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);
    if (pMatches) {
      content = pMatches.map(p => p.replace(/<[^>]*>/g, '').trim()).filter(Boolean).join('\n\n');
    }
  }

  return { title, content };
}
