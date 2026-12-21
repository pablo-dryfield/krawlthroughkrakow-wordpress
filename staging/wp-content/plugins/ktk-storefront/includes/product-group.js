(() => {
  'use strict';
  const sections = document.querySelectorAll('section[data-ktk-product-group]');
  if (!sections.length) return;
  const { groupsUrl, productsUrl, storeUrl, imagesUrl } = sections[0].dataset;
  const currency = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'PLN' });

  async function read(url, cache = 'default') {
    const response = await fetch(url, { mode: 'same-origin', credentials: 'omit', redirect: 'error', cache });
    if (!response.ok) throw new Error('Public feed unavailable');
    return response.json();
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function eligible(product, today) {
    if (!product || product.status === false || product.isActive === false
      || typeof product.name !== 'string' || !product.name.trim()
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) || !product.slug.endsWith('-' + product.id)) return false;
    const schedule = product.config?.availability;
    if (!schedule) return true;
    const dates = schedule.allowedDates ?? schedule.availableDates;
    const fixed = schedule.fixedDate ?? schedule.date;
    const mode = schedule.dateMode ?? (fixed ? 'fixed' : dates?.length ? 'allowed_dates' : 'flexible');
    if (mode === 'flexible' || mode === 'open') return true;
    const choices = mode === 'fixed' || mode === 'fixed_date' ? [fixed] : dates;
    return Array.isArray(choices) && choices.some(date => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) return false;
      const override = schedule.dateOverrides?.find(item => item?.date === date && item.enabled !== false);
      return override ? !['blocked', 'closed'].includes(override.mode)
        : !schedule.blockedDates?.some(item => item?.date === date);
    });
  }

  function photo(product, images) {
    const cover = product.imageUrl || product.images?.[0]?.url || product.images?.[0];
    if (typeof cover !== 'string' || !cover) return null;
    const url = new URL(cover, location.href);
    if (url.username || url.password || (url.origin !== location.origin
      && url.origin !== 'https://media.krawlthroughkrakow.com')) return null;
    const image = element('img');
    image.alt = '';
    image.decoding = 'async';
    image.loading = 'lazy';
    const entry = images[cover];
    if (entry?.productId === product.id && Array.isArray(entry.variants)) {
      const variants = entry.variants.filter(item => Number.isInteger(item.width)
        && /^catalog-images\/product-\d+-\d+-[a-f0-9]+\.(?:jpg|webp|png)$/.test(item.path));
      if (variants.length) {
        image.sizes = '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 360px';
        image.srcset = variants.map(item =>
          new URL('../assets/' + item.path, imagesUrl).href + ' ' + item.width + 'w').join(', ');
        image.addEventListener('error', () => image.removeAttribute('srcset'), { once: true });
      }
    }
    image.src = url.href;
    return image;
  }

  function card(product, images, today) {
    if (!eligible(product, today)) return null;
    const image = photo(product, images);
    if (!image) return null;
    const link = element('a');
    link.href = new URL(product.slug + '/', storeUrl).href;
    const price = product.price;
    const amount = price?.currency === 'PLN' && Number(price.amount) > 0 && Number.isFinite(Number(price.amount))
      ? 'From ' + currency.format(price.amount) : 'See options';
    const arrow = element('span', '→');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(image);
    const minimum = Number(product.config?.minParticipants);
    if (Number.isSafeInteger(minimum) && minimum > 1) link.append(element('small', minimum + '+ guests'));
    link.append(element('h3', product.name), element('strong', amount), arrow);
    return link;
  }

  async function render() {
    const store = new URL(storeUrl);
    if (store.origin !== location.origin || !store.pathname.endsWith('/store2/')) return;
    const [{ groups }, { products }, manifest] = await Promise.all([
      read(groupsUrl, 'no-store'), read(productsUrl), read(imagesUrl).catch(() => null),
    ]);
    if (!Array.isArray(groups) || !Array.isArray(products)) return;
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const byId = new Map(products.filter(item => Number.isInteger(item?.id)).map(item => [item.id, item]));
    for (const section of sections) {
      const group = groups.find(item => item?.enabled === true && item.key === section.dataset.ktkProductGroup);
      if (typeof group?.name !== 'string' || !group.name.trim() || !Array.isArray(group.productIds)) continue;
      const grid = element('div');
      for (const id of new Set(group.productIds)) {
        try {
          const link = card(byId.get(id), manifest?.images ?? {}, today);
          if (link) grid.append(link);
        } catch { /* Skip malformed catalogue entries independently. */ }
      }
      if (!grid.childElementCount) continue;
      section.replaceChildren(element('h2', group.name), grid);
      section.hidden = false;
    }
  }

  // No checkout or tracking scripts are required for editorial product cards.
  render().catch(() => { /* Keep optional placements hidden if a feed fails. */ });
})();
