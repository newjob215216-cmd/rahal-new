---
name: Expo map platform boundary
description: Platform separation needed to keep native maps from entering the Expo web dependency graph.
---

Keep all react-native-maps imports inside native-resolved component files. Web-resolved files must not import or re-export the native package.

**Why:** A direct route-level import pulls React Native internal code into the Expo web bundle and causes every route to fail, even routes that never render the map.

**How to apply:** Share map data and callbacks through platform-neutral props, provide separate native and web renderers, and verify both native typechecking and a complete Expo web bundle after map changes.