# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Platform and tenant administrators, operations managers, accountants, drivers, porters, and passengers complete day-to-day transport workflows.
- Insurers publish travel-insurance products and station managers configure insurance on route travel dates.
- Verified private drivers publish spare-seat rides and manage passenger requests outside station dispatch.

## Product Purpose

Community Transport connects passengers, stations, fleets, and independent private drivers. It supports route discovery and booking, dispatch, fleet and people operations, finance, approvals, safety records, travel insurance, and private-driver ride requests.

## Positioning

The product is an operations-first transport workspace that keeps booking, dispatch, finance, verification, safety, insurance, and independent ride coordination in one role-aware system.

## Operating Context

Users work on desktop and mobile, often switching frequently between operational panels and approval tasks. The interface must preserve the existing workflows and role permissions while reducing the time needed to find and act on the current task.

## Capabilities and Constraints

- Preserve existing station rides, routes, trips, driver and vehicle management, fee accounting, onboarding, audit, and passenger booking behavior.
- Include travel-insurance selection in station ride booking, optional by default and required for configured route/travel-date combinations.
- Include passenger safety profiles with date of birth, encrypted Ghana Card data, and next-of-kin details.
- Include insurer product management and private-driver profiles, listings, verification, and route-matching requests.
- Server APIs and database migrations are already implemented; this redesign is UI/UX-only and must not change server behavior.
- The redesign source is `src/UI-REDESIGN.md`.

## Brand Commitments

- Existing product name: Community Transport.
- Existing Ghana transport context and African operational tone remain relevant.
- The UI redesign uses a role-aware desktop sidebar, single-panel navigation, mobile drawer/bottom navigation, maker/checker approvals, pagination, and a device-level appearance panel.

## Evidence on Hand

- Current frontend: `public/index.html`, `public/app.js`, `public/app.css`, and `public/app-base.css`.
- Redesign specification: `src/UI-REDESIGN.md`.
- Existing API behavior and role workflows in `server.js`, `mobility.js`, and `test.js`.

## Product Principles

- Tasks over decoration: lead users directly to the next operational action.
- Role-aware by default: show only relevant tools while preserving permissions.
- Dense when useful, spacious when focused: keep data scanable without exhausting users.
- Separate station operations from independent private rides.
- Insurance and safety information must remain clear, verified, and responsibly presented.

## Accessibility & Inclusion

- Support keyboard navigation, visible focus states, semantic controls, readable contrast, touch-sized actions, and responsive table/card layouts.
