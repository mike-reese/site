+++
title = "Storefront fitment filter"
headline = "Lifting month-1 online sales 99% by filtering every product for machine fit inside Shopify's limits"
org = "Attachments King"
period = "2025"
role = "Sole Developer"
stack = ["Shopify Liquid", "TypeScript", "GraphQL", "Shopify metaobjects and metafields", "IndexedDB", "Checkout UI extensions", "AWS CDK", "Lambda", "DynamoDB"]
summary = "Rebuilt Attachments King's Shopify storefront so shoppers filter the full catalog across 5,000+ machine configurations using per-product Bloom filters and carry their chosen machine into checkout. Month-1 online-store sales jumped 99% to $245K while sales-team draft orders dropped 42%."
agentic = 0.0
order = 2
tags = ["Frontend"]
+++

## Problem

A shopper picks their machine once and expects to see only the attachments that fit it. Shopify's collection pages only filter on static fields defined ahead of time, so they cannot filter an entire catalog across more than 5,000 machine configurations. Shipping the raw compatibility matrix to the browser would bloat page weight and expose proprietary fitment data. Without self-serve fitment filtering, buyers had to call the sales team for manual quotes, capping online conversion.

## First principles

The browser never needs the fitment table. For one chosen machine, it only needs a yes-or-no membership check per product. A Bloom filter answers set membership in a few kilobytes and never produces a false negative. Sized for a 1e-6 false-positive rate over sets of up to 5,000 machine configurations, a false positive is almost impossible, and carrying the chosen machine onto the order lets fulfillment verify every shipment before it leaves the warehouse.

## Approach

Machines live in Shopify as metaobjects, backed by a serverless AWS CDK, Lambda, DynamoDB, and HMAC proxy that maintains storefront projections. For each product, the pipeline hashes every compatible machine GID into a Bloom filter sized for the 1e-6 false-positive target and writes it to a product metafield. In the storefront theme:

- a minified Bloom decoder evaluates each product's filter in the browser against the chosen machine's GID;
- an event bus feeds one reducer holding full collection state, so filtering and sorting run as pure functions over the entire catalog instead of only the current paginated slice;
- shoppers can sort by fastest delivery or highest rated and filter by in-stock availability;
- IndexedDB caches product metadata locally and refreshes only products whose records changed;
- the selected machine persists across sessions, renders fit badges on product cards and detail pages, and travels through the cart and Checkout UI extensions onto the completed order.

<figure class="video" id="loom-walkthrough">
  <div style="background:#12161D;color:#F1F3F8;border:1px solid #2A3242;border-radius:12px;padding:1.25rem 1.4rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">
    <div>
      <div style="font-family:var(--mr-font-mono);font-size:0.72rem;letter-spacing:0.08em;text-transform:uppercase;color:#5889FF;margin-bottom:0.35rem;">RECORDED WALKTHROUGH · LOOM</div>
      <div style="font-weight:600;font-size:1rem;color:#F1F3F8;">Storefront fitment filter user flow</div>
      <div style="font-size:0.86rem;color:#9099AD;margin-top:0.2rem;">Choose a machine, see fit on every product, filter to what fits, and carry the machine into checkout.</div>
    </div>
    <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
      <button type="button" onclick="const host=this.closest('figure');host.innerHTML='<iframe src=&quot;https://www.loom.com/embed/10ae61e11f6b42d08663fbf901daa13a&quot; title=&quot;The storefront user flow&quot; allow=&quot;fullscreen; picture-in-picture&quot; allowfullscreen style=&quot;width:100%;aspect-ratio:16/9;border:0;border-radius:12px;&quot;></iframe><figcaption>The shopper flow: choose a machine, see fit on every product, filter to what fits, and check out with the machine on the order.</figcaption>';" style="background:#C80828;color:#F1F3F8;border:1px solid #C80828;border-radius:8px;padding:0.55rem 0.95rem;min-height:44px;display:inline-flex;align-items:center;font-weight:600;font-size:0.84rem;cursor:pointer;">Play embedded video</button>
      <a href="https://www.loom.com/share/10ae61e11f6b42d08663fbf901daa13a" target="_blank" rel="noopener noreferrer" style="background:#1A202B;color:#F1F3F8;border:1px solid #2A3242;border-radius:8px;padding:0.55rem 0.95rem;min-height:44px;display:inline-flex;align-items:center;font-size:0.84rem;text-decoration:none;">Open on Loom</a>
    </div>
  </div>
  <figcaption>The shopper's flow: choose a machine, see fit on every product, filter to what fits, and check out with the machine on the order.</figcaption>
</figure>

<section id="bloom-demo" class="horology-embed" aria-label="Interactive Bloom-filter and physics-margin demo">
  <p>Loading interactive 5,000-item Bloom-filter and physics-margin bench...</p>
</section>
<script src="/static/bloom-widget.js"></script>

## Skills I taught myself

- **Shopify theme and checkout engineering.** Liquid, GraphQL, metaobjects, metafields, and Checkout UI extensions.
- **Probabilistic data structures.** Sizing Bloom filter bit arrays and hash counts from set cardinality and target error rate.
- **Event-driven front-end state.** Designing an event bus, typed commands, and a single reducer for full-catalog filtering.
- **Browser persistence and serverless proxying.** Client-side IndexedDB delta caching paired with an HMAC-authenticated AWS Lambda and DynamoDB proxy.

## Result

In the first month after launch at Attachments King, online-store sales rose 99% to $245K while draft orders placed manually by the sales team fell 42%. Self-serve fitment checkout helped scale Attachments King from $0 to $4.25M in bootstrapped annual revenue with over 100% YoY growth every year on a team of 5.

[![Shopify analytics for November 2025 against October 2025: online-store sales $245K, up 99%](/static/img/storefront-online-sales.jpg)](/static/img/storefront-online-sales.jpg)
