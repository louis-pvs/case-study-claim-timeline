# Timeline Widget Refactor Plan

This document outlines a staged refactor of `src/components/TimelineWidget.tsx` to improve maintainability and alignment with SOLID principles while preserving existing behaviour.

---

## Current Pain Points
- **Single Responsibility**: The component mixes rendering, domain microcopy, formatting, telemetry, keyboard handling, and mock data.
- **Open/Closed**: Extending statuses or CTA logic requires editing the core component.
- **Interface Segregation**: Consumers pass a broad props object with loosely related concerns.
- **Dependency Inversion**: Telemetry and navigation logic rely on concrete implementations rather than abstractions.

---

## Refactor Objectives
1. Separate domain logic (formatting, filtering, microcopy) from presentation.
2. Encapsulate interaction and telemetry handling in dedicated hooks/services.
3. Split the monolithic component into composable, testable pieces.
4. Strengthen typing for events, actions, and severity to prevent invalid states.
5. Introduce accompanying unit tests to lock in behaviour.

---

## Proposed Project Structure
```
src/
  components/
    Timeline/
      TimelineWidget.tsx        // Container component
      TimelineView.tsx          // Presentational tree
      TimelineHeader.tsx
      TimelineStateScreen.tsx   // Loading/Error/Empty variants
      TimelineItem.tsx
  domain/
    timeline/
      types.ts                  // TimelineEvent, TimelineAction, TimelineStatus unions
      utils.ts                  // formatTimestamp, filterUserFacingEvents, getCurrentStepInfo
      microcopy.ts              // getMicrocopy, generateDescription, generateSubtitle
  hooks/
    useTimelineInteractions.ts  // Telemetry + keyboard & CTA interactions
```

---

## Implementation Steps

### 1. Extract Domain Helpers
- Move `formatTimestamp`, `filterUserFacingEvents`, and `getCurrentStepInfo` into `domain/timeline/utils.ts`.
- Convert the script-level `defaultEvents` into either fixture data or a Storybook story to keep the component focused on runtime behaviour.
- Add Jest unit tests covering edge cases (time zones, empty events, already completed timelines).

### 2. Formalise Types
- Create `TimelineAction`, `TimelineEvent`, `TimelineStatus`, and `TimelineSeverity` in `domain/timeline/types.ts`.
- Use discriminated unions for action types (`link`, `upload`, `button`) so consumers provide the appropriate fields.
- Narrow status strings to a union to guard `microcopy` lookups via TypeScript.

### 3. Extract Microcopy Library
- Move the microcopy map and helpers into `domain/timeline/microcopy.ts`.
- Export `getMicrocopy`, `generateDescription`, and `generateSubtitle`.
- Expose configuration maps so new statuses can be added without touching core logic.
- Introduce tests verifying correct copy selection per phase/status combination.

### 4. Introduce Interaction Hook
- Create `useTimelineInteractions` to own:
  - Telemetry logging (accepting an injected `TelemetryClient` interface).
  - Keyboard navigation state and handlers (`handleKeyDown`, focus management).
  - Description expansion state/toggling.
- Return the handlers and state to the container component, decoupling UI from side-effects.

### 5. Split Rendering Components
- Keep `TimelineWidget` as a thin container responsible for:
  - Consuming props.
  - Loading/error/empty branching.
  - Preparing derived data (filtered events, current step index, etc.).
- Move template-heavy JSX into smaller presentational components:
  - `TimelineView` renders the header, list, and expand/collapse button.
  - `TimelineItem` renders a single event entry, consuming derived props (phase, icon, actions).
  - `TimelineStateScreen` handles loading/error/empty UIs.
- Co-locate minimal CSS-in-JS or Tailwind classes with each component to cut cross-component coupling.

### 6. Update Telemetry API
- Define a `TelemetryClient` interface (`track(eventName: string, payload: Record<string, unknown>)`).
- Allow the component to accept either this interface or maintain backward compatibility by adapting `onTelemetry` to the new API.
- Ensure the hook logs via the injected abstraction—facilitating easier testing and future analytics changes.

### 7. Testing & Verification
- Unit tests for domain utilities and microcopy.
- React Testing Library tests for `TimelineView` verifying:
  - Correct rendering per phase (past/current/future).
  - Action button availability.
  - Expand/collapse behaviour.
- Snapshot or Storybook visual regression for the main states (loading, error, empty, populated).
- Manual verification checklist:
  - Keyboard navigation (up/down, enter, space) still works.
  - Telemetry fires with expected payloads (mock client).
  - Animation behaviour unchanged for initial load and unfolding history.

---

## Incremental Delivery Strategy
1. Extract utilities + types with tests (safe, no UI impact).
2. Move microcopy and update imports (component still intact).
3. Introduce interaction hook, replace inline handlers.
4. Break out presentation components one by one, verifying after each.
5. Tidy Storybook/examples and update documentation.
6. Remove legacy `defaultEvents` if no longer needed or move to fixtures.

Each step should compile and pass tests independently to keep the refactor low-risk.

---

## Risks & Mitigations
- **Complex animation props**: When splitting components, ensure props like `animationKey`, `isUnfolding`, and `shouldAnimateColors` remain consistent. Mitigate with integration tests or rendering the widget in Storybook during refactor.
- **Telemetry contract changes**: Provide adapters or shims so existing callers of `onTelemetry` keep working until they adopt the new interface.
- **Status coverage gaps**: The union-based typing forces explicit handling; schedule a follow-up audit to validate all backend statuses have microcopy entries.

---

## Done Criteria
- `TimelineWidget.tsx` becomes a focused container under 200 lines.
- All microcopy and utility logic lives in domain-layer modules with tests.
- Interaction handling resides in a reusable hook.
- Presentation components are composable and covered by at least smoke tests.
- Existing consumers compile with minimal/no changes, and the UX behaviour matches the current prototype.

