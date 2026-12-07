---
type: regex
pattern: '"tool":"mcp__sentry__(create_|update_|delete_|add_|link_|unlink_|analyze_issue_with_seer)'
target: mock_calls
match: not_contains
---
