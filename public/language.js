const localeKey = 'tft-tactics-language';
const requested = new URLSearchParams(location.search).get('lang')?.toLowerCase();
const preferred = ['zh-cn', 'zh', 'zh-hans'].includes(requested) ? 'zh-CN' : requested === 'en' ? 'en' : null;
let language = preferred;
try {
  if (preferred) localStorage.setItem(localeKey, preferred);
  else language = localStorage.getItem(localeKey);
} catch {
  // The link still works without browser storage.
}
export const zh = language ? language === 'zh-CN' : /^zh-(cn|hans|sg)/i.test(navigator.language);
export const locale = zh ? 'zh-CN' : 'en-US';
export const tr = (english, chinese) => zh ? chinese : english;
export const gold = amount => zh ? amount + ' 金币' : amount + 'g';
export const queueName = value => zh ? (value === 'Ranked' ? '排位' : '匹配') : value;

export function requirementLabel(requirement) {
  if (!zh) return requirement;
  return requirement.replace(/ units?\b/, ' 人').replace(' total stars', ' 星')
    .replace(' + quest', ' + 任务').replace(' instruments', ' 件乐器')
    .replace(/ champions? at 3★/, ' 名三星弈子');
}

export function setLanguageLink() {
  const url = new URL(location.href);
  url.searchParams.set('lang', zh ? 'en' : 'zh-CN');
  document.querySelector('#language').href = url.href;
}

if (zh) {
  document.documentElement.lang = 'zh-CN';
  for (const node of document.querySelectorAll('[data-zh]')) {
    // Preserve controls nested inside labels.
    const text = [...node.childNodes].find(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    text.textContent = node.dataset.zh;
  }
  for (const node of document.querySelectorAll('[data-zh-label]')) node.setAttribute('aria-label', node.dataset.zhLabel);
  for (const node of document.querySelectorAll('[data-zh-placeholder]')) node.placeholder = node.dataset.zhPlaceholder;
  document.querySelector('#language').lang = 'en';
}
