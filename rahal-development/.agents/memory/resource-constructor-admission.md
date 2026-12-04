---
name: Constructor admission ordering
description: JavaScript evaluation order at preventive resource boundaries
---

Tracked collection and arena allocation must occur after preventive constructor admission, not in instance field initializers.

**Why:** JavaScript runs instance field initializers before the constructor body. A check written as the body's first statement is therefore too late to prevent Map/Set/array field creation, even if the check correctly rejects a closed resource scope.

**How to apply:** For resource-producing persistence observers, validate the authentic scope before allocating tracked collections in the constructor. A callback-free allocation witness can verify the rejected-constructor path. Logical ceilings still do not establish finite physical V8 or native overhead.
