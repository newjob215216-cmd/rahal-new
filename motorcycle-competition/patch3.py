import re

with open('artifacts/rahal/app/(tabs)/ai.tsx', 'r') as f:
    content = f.read()

# 1. Add Location import
content = content.replace('import * as ImagePicker from "expo-image-picker";', 'import * as ImagePicker from "expo-image-picker";\nimport * as Location from "expo-location";')

# 2. Add location states
state_declarations = """  const [pendingAsset, setPendingAsset] = useState<PendingAsset | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [showLocationChooser, setShowLocationChooser] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<{ key: string, text: string } | null>(null);
  const [locationInput, setLocationInput] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [composerHeight, setComposerHeight] = useState(0);"""
content = content.replace('  const [pendingAsset, setPendingAsset] = useState<PendingAsset | null>(null);', state_declarations)

# 3. Add location handlers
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
content = content.replace('  const prompts = useMemo(() => [', location_handlers + '\n  const prompts = useMemo(() => [')

# 4. Modify prompt list render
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
                      accessibilityRole="button"
                    >
                      <Feather name="check" size={18} color={colors.primaryForeground} />
                    </Pressable>
                  </View>
                  <Pressable onPress={useCurrentLocation} disabled={locationLoading} style={[styles.currentLocationBtn, { flexDirection: rtl ? "row-reverse" : "row" }]} accessibilityRole="button">
                    {locationLoading ? <ActivityIndicator size="small" color={colors.primary} /> : <Feather name="map-pin" size={14} color={colors.primary} />}
                    <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>{t("ai.currentLocation")}</Text>
                  </Pressable>
                </View>
              )}
"""

content = content.replace('onPress={() => void send(prompt.text)}', 'onPress={() => handlePromptTap(prompt.key, prompt.text)}')
content = content.replace('              <View style={styles.promptList}>', '              <View style={styles.promptList}>\n' + location_chooser_ui)

# 5. Restructure layout exactly
header_start = '<View style={[styles.header, { flexDirection: rtl ? "row-reverse" : "row" }]}>'
scrollview_start = '<ScrollView style={styles.chat} contentContainerStyle={styles.chatContent} keyboardShouldPersistTaps="handled">'

content = content.replace(
    header_start, 
    f'<ScrollView style={{{"{ flex: 1 }"}}} contentContainerStyle={{{"{ gap: 10, paddingBottom: composerHeight + 12 }"}}} keyboardShouldPersistTaps="handled">\n          {header_start}'
)

content = content.replace(
    scrollview_start,
    '{/* merged scrollview content */}'
)

original_end_scrollview = """        </ScrollView>

        {!isSignedIn && <Text style={[styles.signInNote, { color: colors.mutedForeground }]}>{t("ai.signIn")}</Text>}"""

docked_footer_ui = """        </ScrollView>
        <View 
          onLayout={(e) => setComposerHeight(e.nativeEvent.layout.height)} 
          style={[styles.dockedFooterContainer, { backgroundColor: colors.background }]}
        >
          {!isSignedIn && <Text style={[styles.signInNote, { color: colors.mutedForeground }]}>{t("ai.signIn")}</Text>}
          {selectedLocation && (
            <View style={[styles.locationChip, { backgroundColor: colors.secondary, flexDirection: rtl ? "row-reverse" : "row" }]}>
              <Feather name="map-pin" size={12} color={colors.secondaryForeground} />
              <Text style={{ color: colors.secondaryForeground, fontSize: 12, flex: 1 }}>{t("ai.locationContext")}: {selectedLocation}</Text>
              <Pressable onPress={() => setSelectedLocation(null)} hitSlop={8} accessibilityRole="button">
                <Feather name="x" size={14} color={colors.secondaryForeground} />
              </Pressable>
            </View>
          )}"""

content = content.replace(original_end_scrollview, docked_footer_ui)

composer_end = """<Pressable testID="ai-send" onPress={() => void send()} disabled={(!draft.trim() && !pendingAsset) || !canCompose} style={[styles.send, { backgroundColor: colors.primary, opacity: (!draft.trim() && !pendingAsset) || !canCompose ? 0.5 : 1 }]}><Feather name="send" size={17} color={colors.primaryForeground} /></Pressable>
        </View>"""
content = content.replace(composer_end, composer_end + '\n        </View>')

styles_to_add = """  dockedFooterContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 10, paddingTop: 10, paddingHorizontal: 20 },
  locationChooser: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12, gap: 12 },
  locationTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  locationInputRow: { gap: 8, alignItems: "center" },
  locationInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44, fontFamily: "Inter_400Regular", fontSize: 14 },
  locationButton: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  currentLocationBtn: { alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 4 },
  locationChip: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8, alignItems: "center", gap: 8 },
  screen: { flex: 1, paddingBottom: 0 },"""
content = content.replace('  screen: { flex: 1, paddingBottom: 10 },', styles_to_add)

# Make Screen component itself not apply paddingHorizontal if possible? Actually dockedFooterContainer doesn't have it unless we add it. Added paddingHorizontal: 20 to dockedFooterContainer.

with open('artifacts/rahal/app/(tabs)/ai.tsx', 'w') as f:
    f.write(content)
