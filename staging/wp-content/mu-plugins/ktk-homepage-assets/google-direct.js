/* Reviewed GTM-PHXGRZ v41: Ads/linking use the existing AW tag. No account change. */
(function (w) {
    if (w.__ktkGoogleDirectReady) return;
    w.__ktkGoogleDirectReady = true;
    var queue = w.dataLayer = w.dataLayer || [], push = queue.push;
    var values = {}, pending = [];
    function inspect(item) {
        if (!item || Object.prototype.toString.call(item) !== '[object Object]') return;
        if (Object.prototype.hasOwnProperty.call(item, 'orderId')) values.orderId = item.orderId;
        if (Object.prototype.hasOwnProperty.call(item, 'orderTotalValue')) values.orderTotalValue = item.orderTotalValue;
        if (item.event !== 'orderComplete') return;
        pending.push(['event', 'conversion', {
            send_to: 'AW-956184209/M7k2CJWjnvobEJHt-McD',
            value: values.orderTotalValue, currency: 'PLN', transaction_id: values.orderId
        }]);
    }
    function flush() {
        while (pending.length) {
            (w.gtag || function () { queue.push(arguments); }).apply(w, pending.shift());
        }
    }
    queue.slice().forEach(inspect);
    queue.push = function () {
        var items = Array.prototype.slice.call(arguments), result = push.apply(this, items);
        items.forEach(inspect);
        flush();
        return result;
    };
    flush();
    queue.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
})(window);
