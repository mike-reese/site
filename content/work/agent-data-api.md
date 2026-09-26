+++
title = "Agent data API"
headline = "One contract, three interfaces for agents and apps"
org = "Matchpoint Intelligence"
period = "2026"
role = "[[confirm: role]]"
stack = ["MCP", "OpenAPI", "Python", "TypeScript", "AWS Lambda", "Cognito", "Stripe"]
summary = "REST, MCP and CLI generated from one contract. 10 MCP tools and 11 resources; the build fails if the schemas drift."
agentic = 0.3
tags = ["AWS", "Python", "MCP", "Skills"]
+++

## Problem

Customers' apps and AI agents needed fitment answers without receiving the dataset. Each interface, whether REST, MCP or CLI, had to give the same answer to the same question.

## First principles

- Interfaces written by hand drift apart. The contract has to be the source, and every interface is generated from it.
- Agents need questions, not tables: “does this fit?”, “what fits this machine?”, “how much of the market does this cover?”.

## Approach

An OpenAPI contract generates Python and TypeScript clients, the REST handlers and the MCP tool schemas. One test changes an MCP tool schema on purpose and checks that the build then fails. The MCP server is stateless Streamable HTTP on a Lambda Function URL, with OAuth client credentials. It exposes 10 tools and 11 resources. Access has entitlement tiers, and usage is metered for billing.

## Skills I taught myself

- **MCP** server design (Streamable HTTP, tool schemas).
- **Multi-tenant auth** (Cognito, OAuth client credentials).
- **Contract-first code generation** from OpenAPI.
- **Usage metering and billing** with Stripe.

## Result

Status: pre-v1. [[confirm: status]] This site's own MCP server uses the same idea: one source, many interfaces.
