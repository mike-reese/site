+++
title = "Storefront fitment filter"
headline = "Filtering every product by machine fit, inside Shopify's limits"
org = "Attachments King"
period = "2025"
role = "[[confirm: role]]"
stack = ["Shopify Liquid", "JavaScript modules", "IndexedDB", "Shopify metafields", "Checkout UI extensions", "React"]
summary = "Let Attachments King shoppers filter every product by their machine, beyond what Shopify's collection pages allow, using a Bloom filter per product carried through to checkout."
order = 2
next = "agent-data-api"
+++

## Problem

A shopper picks their machine once and expects to see only what fits it. Shopify's collection pages filter on fields known ahead of time, so they cannot filter the whole catalog by per-machine fit. [[confirm: wording]] Sending the full fitment data to the browser would be large, and it would give the data away.

## First principles

The browser does not need the fitment data. For one chosen machine it needs a yes or no per product: set membership. A Bloom filter answers membership in a few bytes. It never gives a false “no”, and its rate of false “yes” answers can be tuned. [[confirm: how false positives were handled]]

## Approach

A pipeline computes each product's fit set and writes it as a Bloom filter into a product metafield. The theme:

- keeps the chosen machine across sessions;
- filters collection pages with a custom implementation instead of Shopify's native filter;
- shows fit badges on product cards and product pages;
- caches in IndexedDB and refreshes only the products that changed;
- carries the machine and its fit status through the cart to checkout, with a checkout UI extension.

## Skills I taught myself

- **Shopify theme architecture** (Liquid, metafields, checkout UI extensions).
- **Bloom filters**: sizing, hashing and error rates.
- **Client-side caching** with IndexedDB.
- **Fitment UX**: persistent machine selection and fit badges.

## Result

[[confirm: outcome — conversion, returns, or adoption]] Built May–December 2025.
