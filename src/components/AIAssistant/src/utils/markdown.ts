/**
 * Markdown 转换工具
 */
import showdown from 'showdown';

// 创建 Showdown 转换器
const converter = new showdown.Converter({
  tables: true,
  strikethrough: true,
  tasklists: true,
  simpleLineBreaks: true,
  openLinksInNewWindow: true,
  emoji: true,
  noHeaderId: true, // 不生成标题ID
  ghCodeBlocks: true, // GitHub风格代码块
});

/**
 * 将 Markdown 转换为 HTML
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown) return '';
  return converter.makeHtml(markdown);
}

