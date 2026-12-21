import { evaluateProductAvailability, normalizeAvailabilityConfig } from './availability.js';
import { getPastCampaign } from './product-content.js';
import { catalogCoverImage } from './responsive-catalog-images.js';

// Multiple experiences in the same order may cover the very same people.
export function receiptGuests(items) {
  return items.reduce((largest, item) => Math.max(largest, Number(item.quantity) || 1), 1);
}

export function successGroupKey(config, items) {
  const count = receiptGuests(items);
  const match = config.successRules.find(rule => count >= rule.minGuests
    && (rule.maxGuests === null || count <= rule.maxGuests));
  return match?.groupKey ?? config.defaultGroupKey;
}

// The paid receipt supplies the offer. The public catalogue can change or
// filter out activities before this section appears.
export function visibleActivityOffer(discount, activities, now = Date.now()) {
  if (!activities.length || !Array.isArray(discount?.productIds)
    || typeof discount.code !== 'string' || !discount.code.trim() || discount.code.length > 64
    || typeof discount.headline !== 'string' || !discount.headline.trim()
    || typeof discount.conditions !== 'string'
    || (discount.validTo !== null && !(Date.parse(discount.validTo) > now))) return null;
  const eligible = new Set(discount.productIds);
  const matches = activities.filter(product => eligible.has(Number(product.id)));
  if (!matches.length) return null;
  return { ...discount, eligible, partial: !discount.storewide && matches.length !== activities.length };
}

function hasUpcomingDates(product, today) {
  if (getPastCampaign(product, today)) return false;
  const availability = normalizeAvailabilityConfig(product.config);
  if (!['fixed', 'allowed_dates'].includes(availability?.dateMode)) return true;
  const dates = availability.dateMode === 'fixed' ? [availability.fixedDate] : availability.allowedDates;
  return dates?.some(date => date >= today
    && evaluateProductAvailability(product.config, { experienceDate: date }).available);
}

// Other placements can select a stable group key without referring to a receipt.
export function groupProducts(config, key, products, items = []) {
  const group = config.groups.find(entry => entry.enabled && entry.key === key);
  if (!group) return [];
  const purchased = new Set(items.map(item => Number(item.productId)));
  const slugs = new Set(items.map(item => item.productSlug));
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const byId = new Map(products.map(product => [Number(product.id), product]));
  return group.productIds
    .filter(id => !purchased.has(id))
    .map(id => byId.get(id))
    .filter(product => product?.name && /^[a-z0-9-]+$/.test(product.slug || '')
      && !slugs.has(product.slug) && catalogCoverImage(product) && hasUpcomingDates(product, today));
}
