# OpenClaw integration direction

## What OpenClaw is

OpenClaw is a self-hosted, MIT-licensed agent gateway. The software is free to run, but the model provider, hosting, messaging services and any external APIs configured by the customer can still have their own costs.

Official project: https://github.com/openclaw/openclaw  
Official docs: https://docs.openclaw.ai/

## TaskFlow's role

TaskFlow remains the persistent execution and operations layer:
- workspace-scoped tasks, reminders and shopping lists;
- durable task state, history and reporting;
- workflow packs for individuals, product managers, e-commerce operations, clinic administration and legal operations;
- customer-owned provider and business API connections.

OpenClaw is an optional, customer-operated agent runtime. It is not a mandatory dependency and TaskFlow will not resell model tokens or third-party API usage.

## Security boundary

Do not paste a personal OpenClaw Gateway token into the TaskFlow browser UI. OpenClaw documents that bearer authentication for its Gateway HTTP APIs is operator-level access, not a narrow per-task permission. A leaked token could therefore grant broad control over the customer's Gateway.

The supported integration design should be a customer-run bridge (or a dedicated, restricted Gateway) that:
1. runs in the customer's own environment;
2. initiates an outbound, authenticated connection to TaskFlow;
3. receives only the workspace-scoped actions the customer has approved;
4. exposes a limited set of TaskFlow operations to the OpenClaw agent;
5. keeps the customer's model credentials, business API keys and Gateway credentials under their control.

Avoid making a private Gateway reachable from the public internet. Use private ingress or an authenticated tunnel, pairing/allowlists for chat channels, and least-privilege tool policies. Review the OpenClaw security guide before connecting any channel or tool.

## MVP status

The TaskFlow MVP currently provides native workspace tasks, task due dates, in-app reminders, shopping lists and a data-backed daily operations brief. The OpenClaw connector is shown as planned, not live. The bridge, per-workspace scoped credentials, approval controls and production connection health checks must be implemented before it is advertised as connected.

## Initial tool scope for the bridge

- create/list/complete workspace tasks;
- create/list/complete reminders;
- create/list/check off shopping-list items;
- read a daily brief.

The bridge should not expose raw database access, arbitrary SQL, shell execution, legal advice, medical decision-making or unreviewed external writes.
