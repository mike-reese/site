+++
title = "Rebuilding the Attachments King storefront"
headline = "Shop by machine at Attachments King"
org = "Attachments King"
period = "2025"
role = "Founder"
stack = ["Shopify Liquid","JavaScript","IndexedDB","Checkout UI extensions"]
summary = "I rebuilt the front end so buyers could filter the whole store by their machine. Online revenue rose 99% to $245,000 in the first month. We kept the machine on every order for one last check."
order = 1
tags = ["Frontend"]
+++

## Problem

I wanted a customer to pick a machine once and see every attachment we sold that would fit it. CarParts.com had done this for cars. In heavy equipment we were still checking by phone and email.

I knew how often that got in the way of a sale. We tracked our calls at Attachments King and **80% started with “Will it fit my machine?”** A lot of the time that was the customer’s only question.

I couldn’t find a system that would calculate fit across equipment brands. I invented one. Then I found out Shopify couldn’t give my customers the shopping experience I had in mind.

## First principles

I’d already worked out how to [calculate fit from the parts on a machine](/work/compatibility-engine/). Now I had to get that answer to a shopper fast enough for it to be useful.

Say you’re on page one of a collection. The only bucket that fits your loader happens to be on page six. If I hide everything that doesn’t fit on the page you’re looking at, I’ve just told you we don’t sell a bucket for your machine.

I needed to filter the entire collection **before** I divided it into pages. [Shopify’s collection API](https://shopify.dev/docs/api/storefront/latest/input-objects/ProductFilter) could filter on predefined fields. I couldn’t ask it to run my fit calculation against every product for the machine you’d picked.

A brush mulcher might come with half a dozen motors. Your loader could run two of them. Hiding the whole mulcher would cost us the sale. Saying the mulcher fit without checking which motor you were buying could cost us a return.

I needed two answers. Is there an option on this product that fits? Does the particular option in your cart fit?

## Approach

I rebuilt the entire front end in Shopify Liquid and JavaScript. The heavy lifting happened in [a graph on AWS](/work/compatibility-engine/). Every purchasable variant came back with its own list of compatible machines. A single list could have thousands of entries.

I didn’t want to ship all those lists to your browser. You only wanted to know whether your machine was on them.

I stored the machines as Shopify metaobjects. Each one already had a unique ID. I hashed the IDs in each variant’s list into a compact bit array called a **Bloom filter**. I could store the result in a Shopify metafield.

When you picked a machine, your browser hashed that same ID and checked the corresponding bits. A single empty bit ruled the variant out. If every bit was on, there was a small chance other IDs had filled the same positions.

I wrote a reducer that applied the shopper’s choices to the full collection, sorted the results and only then rendered the page. I cached products in IndexedDB so a returning buyer only had to download the ones that had changed.

I kept the machine and the “compatible only” setting as you moved between collections. A product stayed in the results if any of its options fit. On the product page I checked the exact option you picked. If you changed machines, the badges and cart updated too.

In the [sample store above](#shop), you can see this happen with the first mulcher. One of its motors is wrong for the standard loader, one works and a third needs a high-flow circuit.

## Skills I taught myself

The smaller I made the filter, the less data you had to download. It also made it more likely I’d show you something that didn’t fit. The cost of sending somebody the wrong attachment made that an easy decision.

I sized the filters for a target of one false positive per million checks against machines outside the set. I still wanted another person checking before we put a bucket on a truck.

<h3 id="orders">What did our team see at checkout?</h3>

I’d bootstrapped Attachments King to $4.21M in annual revenue and hired five people. I built the website and the technology behind it myself and trained the team to use it. I wanted to save them some of the time they spent verifying orders, too.

I already had the ID for the fit check. I carried it through checkout and put the machine on the order. My fulfillment team could check the exact combination on the screen they were already using. They could get the order moving sooner and skip the call back to the customer to ask what they owned.

It also gave me something I hadn’t had before. I could look at what the owners of a particular machine actually bought, right down to the motor on the mulcher.

## Result

In November 2025, the first month after launch, **online revenue rose 99% to $245,000** compared with October. Revenue from orders our team drafted by hand fell 42%. The change I could see was how much more business customers were doing on their own. I can’t tell how much of the change came from the rebuild alone.

[![November 2025 Shopify sales compared with October. The chart shows sales dollars by channel and the total.](/static/img/storefront-online-sales.jpg)](/static/img/storefront-online-sales.jpg)

Then a competitor got in touch. They wanted to [buy the technology outright](/work/compatibility-engine/).
