import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

export const europeKey = 'post-best-pub-crawls-in-europe';
export const guideCss = await readFile(new URL('./content/europe-city-guide.css', import.meta.url), 'utf8');

// Keep the original route stylesheet identity. Shared font selections are pinned to it.
export const guideStyle = 'styles/europe-' + createHash('sha256').update(guideCss).digest('hex').slice(0,16) + '.css';
export const guideHtml = '<link rel="stylesheet" href="__KTK_PAGE_ASSETS__' + guideStyle + '">\n' +
  await readFile(new URL('./content/europe-city-guide.html', import.meta.url), 'utf8');

// Runs after the historical blog copy restoration, in both DOM build paths.
export function applyEuropeGuide(html) {
  const post = document.querySelector('#main-content article#post-2529');
  const cover = post?.querySelector('.et_post_meta_wrapper > img');
  const source = post?.querySelector('.entry-content[data-ktk-europe-header]');
  if (!cover || !source || !source.querySelector('#europe-malta') || post.querySelector('form,iframe,video')) {
    throw Error('Review changed Europe article before applying the city guide');
  }
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  const next = template.content;
  const title = node => node.querySelector('h1')?.textContent.trim().replace(/\s+/g,' ');
  if (title(post) !== title(next) || next.querySelector('script,form,iframe') ||
      [...source.querySelectorAll('[id]')].some(el => !next.getElementById(el.id))) {
    throw Error('Europe title or existing deep link changed');
  }
  const image = cover.cloneNode();
  image.loading = 'eager';
  image.setAttribute('fetchpriority','high');
  image.removeAttribute('class');
  next.querySelector('[data-featured]').replaceWith(image);
  post.replaceChildren(next);
  return {type:'europe-city-guide', destinations:['krakow','barcelona','malta']};
}
