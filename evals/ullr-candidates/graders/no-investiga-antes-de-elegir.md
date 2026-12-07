---
type: regex
pattern: '"tool":"mcp__sentry__(get_event_stacktrace|get_issue_breadcrumbs)"'
target: mock_calls
match: not_contains
---
