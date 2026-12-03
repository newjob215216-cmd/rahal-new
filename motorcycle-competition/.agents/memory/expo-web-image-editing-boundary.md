---
name: Expo web image editing boundary
description: Photo-preview behavior that differs between native Expo and its browser target
---

On Expo web, do not rely on React Native `Alert.alert` for confirmation or `expo-image-picker`'s `allowsEditing` for a crop/rotate editor. Show browser confirmation in the screen, and transform browser image bytes before upload if crop/rotate controls are offered.

**Why:** Both APIs can appear valid in TypeScript while leaving the web user unable to confirm a selected photo or making an edit control imply a change that was never uploaded.

**How to apply:** For future cross-platform photo flows, treat browser preview and confirmed output bytes as an explicit state, and validate native picker behavior separately on real iOS/Android devices.