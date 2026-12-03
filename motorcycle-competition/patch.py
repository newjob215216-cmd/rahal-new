import re
import os

with open('artifacts/rahal/app/(tabs)/ai.tsx', 'r') as f:
    content = f.read()

# Add Location import
content = content.replace('import * as ImagePicker from "expo-image-picker";', 'import * as ImagePicker from "expo-image-picker";\nimport * as Location from "expo-location";')

# Add location states
state_declarations = """  const [pendingAsset, setPendingAsset] = useState<PendingAsset | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [showLocationChooser, setShowLocationChooser] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<{ key: string, text: string } | null>(null);
  const [locationInput, setLocationInput] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [composerHeight, setComposerHeight] = useState(0);"""
content = content.replace('  const [pendingAsset, setPendingAsset] = useState<PendingAsset | null>(null);', state_declarations)

# Add handlePromptTap, submitLocation, useCurrentLocation
location_handlers = """
  const submitLocation = useCallback((loc: string) => {
    setSelectedLocation(loc);
    setShowLocationChooser(false);
    if (pendingPrompt) {
      void send(`${pendingPrompt.text} in ${loc}`);
      setPendingPrompt(null);
    }
  }, [pendingPrompt, send]);

  const useCurrentLocation = useCallback(async () => {
    try {
      setLocationLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError(t("ai.locationPermission"));
        setLocationLoading(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const coords = `${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}`;
      submitLocation(coords);
    } catch (e) {
      setError(t("ai.locationPermission"));
    } finally {
      setLocationLoading(false);
    }
  }, [submitLocation, t]);

  const handlePromptTap = useCallback((promptKey: string, promptText: string) => {
    if ((promptKey === "riderSpots" || promptKey === "preRideWeather") && !selectedLocation) {
      setPendingPrompt({ key: promptKey, text: promptText });
      setShowLocationChooser(true);
      return;
    }
    const finalPrompt = selectedLocation && (promptKey === "riderSpots" || promptKey === "preRideWeather") 
      ? `${promptText} in ${selectedLocation}` 
      : promptText;
    void send(finalPrompt);
  }, [selectedLocation, send]);
"""

# Insert location handlers before prompts useMemo
content = content.replace('  const prompts = useMemo(() => [', location_handlers + '\n  const prompts = useMemo(() => [')

# Update send call in prompt list
content = content.replace('onPress={() => void send(prompt.text)}', 'onPress={() => handlePromptTap(prompt.key, prompt.text)}')

# Render location chooser inside prompt list
location_chooser_ui = """
              {showLocationChooser && (
                <View style={[styles.locationChooser, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.locationTitle, { color: colors.foreground, textAlign: rtl ? "right" : "left" }]}>{t("ai.locationRequired")}</Text>
                  <View style={[styles.locationInputRow, { flexDirection: rtl ? "row-reverse" : "row" }]}>
                    <TextInput
                      value={locationInput}
                      onChangeText={setLocationInput}
                      placeholder={t("ai.locationPlaceholder")}
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.locationInput, { color: colors.foreground, borderColor: colors.border, textAlign: rtl ? "right" : "left" }]}
                    />
                    <Pressable 
                      onPress={() => { if (locationInput.trim()) submitLocation(locationInput.trim()); }} 
                      style={[styles.locationButton, { backgroundColor: colors.primary, opacity: locationInput.trim() ? 1 : 0.5 }]}
                      disabled={!locationInput.trim()}
                    >
                      <Feather name="check" size={18} color={colors.primaryForeground} />
                    </Pressable>
                  </View>
                  <Pressable onPress={useCurrentLocation} disabled={locationLoading} style={[styles.currentLocationBtn, { flexDirection: rtl ? "row-reverse" : "row" }]}>
                    {locationLoading ? <ActivityIndicator size="small" color={colors.primary} /> : <Feather name="map-pin" size={14} color={colors.primary} />}
                    <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>{t("ai.currentLocation")}</Text>
                  </Pressable>
                </View>
              )}
"""
content = content.replace('              <View style={styles.promptList}>', '              <View style={styles.promptList}>\n' + location_chooser_ui)


# Now fix layout for "flex footer docked above the tab bar/safe area".
# We need to wrap everything above the composer in the ScrollView, and place the composer inside a docked footer.
# First, remove `<KeyboardAvoidingView style={styles.flex} behavior="padding">`
# Actually, wait, let's keep KeyboardAvoidingView but restructure inside.
content = re.sub(
    r'<View style={\[styles\.header, \{ flexDirection: rtl \? "row-reverse" : "row" \}\]}>.*?</ScrollView>',
    lambda m: '<ScrollView style={styles.chat} contentContainerStyle={[styles.chatContent, { paddingBottom: composerHeight + 12 }]} keyboardShouldPersistTaps="handled">\n          ' + m.group(0).replace('<ScrollView style={styles.chat} contentContainerStyle={styles.chatContent} keyboardShouldPersistTaps="handled">', '').replace('</ScrollView>', '') + '\n        </ScrollView>',
    content,
    flags=re.DOTALL
)

# Render location chip in composer
location_chip_ui = """
        <View 
          onLayout={(e) => setComposerHeight(e.nativeEvent.layout.height)} 
          style={[styles.dockedFooterContainer, { backgroundColor: colors.background }]}
        >
          {!isSignedIn && <Text style={[styles.signInNote, { color: colors.mutedForeground }]}>{t("ai.signIn")}</Text>}
          {pendingAsset && (
            <View style={[styles.attachment, { borderColor: colors.border, backgroundColor: colors.card, flexDirection: rtl ? "row-reverse" : "row" }]}>
              <Feather name="image" size={16} color={colors.primary} />
              <Text numberOfLines={1} style={[styles.attachmentText, { color: colors.foreground }]}>{pendingAsset.name}</Text>
              <Pressable onPress={() => setPendingAsset(null)} hitSlop={8}><Feather name="x" size={16} color={colors.mutedForeground} /></Pressable>
            </View>
          )}
          {selectedLocation && (
            <View style={[styles.locationChip, { backgroundColor: colors.secondary, flexDirection: rtl ? "row-reverse" : "row" }]}>
              <Feather name="map-pin" size={12} color={colors.secondaryForeground} />
              <Text style={{ color: colors.secondaryForeground, fontSize: 12, flex: 1 }}>{t("ai.locationContext")}: {selectedLocation}</Text>
              <Pressable onPress={() => setSelectedLocation(null)} hitSlop={8}>
                <Feather name="x" size={14} color={colors.secondaryForeground} />
              </Pressable>
            </View>
          )}
"""

content = content.replace(
    '        {!isSignedIn && <Text style={[styles.signInNote, { color: colors.mutedForeground }]}>{t("ai.signIn")}</Text>}',
    location_chip_ui
)

content = content.replace(
    '        <View style={[styles.composer, { borderColor: colors.border, backgroundColor: colors.card, flexDirection: rtl ? "row-reverse" : "row" }]}>',
    '          <View style={[styles.composer, { borderColor: colors.border, backgroundColor: colors.card, flexDirection: rtl ? "row-reverse" : "row" }]}>'
)

# And add the closing tag for the docked footer container
content = content.replace(
    '          <Pressable testID="ai-send" onPress={() => void send()} disabled={(!draft.trim() && !pendingAsset) || !canCompose} style={[styles.send, { backgroundColor: colors.primary, opacity: (!draft.trim() && !pendingAsset) || !canCompose ? 0.5 : 1 }]}><Feather name="send" size={17} color={colors.primaryForeground} /></Pressable>\n        </View>',
    '          <Pressable testID="ai-send" onPress={() => void send()} disabled={(!draft.trim() && !pendingAsset) || !canCompose} style={[styles.send, { backgroundColor: colors.primary, opacity: (!draft.trim() && !pendingAsset) || !canCompose ? 0.5 : 1 }]}><Feather name="send" size={17} color={colors.primaryForeground} /></Pressable>\n          </View>\n        </View>'
)


# Add styles
styles_to_add = """
  dockedFooterContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 10, paddingTop: 10 },
  locationChooser: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12, gap: 12 },
  locationTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  locationInputRow: { gap: 8, alignItems: "center" },
  locationInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44, fontFamily: "Inter_400Regular", fontSize: 14 },
  locationButton: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  currentLocationBtn: { alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 4 },
  locationChip: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8, alignItems: "center", gap: 8 },
"""
content = content.replace('  screen: { flex: 1, paddingBottom: 10 },', '  screen: { flex: 1, paddingBottom: 0 },\n' + styles_to_add)

with open('artifacts/rahal/app/(tabs)/ai.tsx', 'w') as f:
    f.write(content)
