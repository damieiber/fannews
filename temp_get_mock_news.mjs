import { buildMockFeed } from './lib/mockFeed.ts';

const mockFeed = buildMockFeed();
const mockNews = mockFeed.filter(item => item.type === 'news' || item.type === 'news_group');

console.log(JSON.stringify(mockNews, null, 2));