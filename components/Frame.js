import { StatusBar } from "expo-status-bar";
import { StyleSheet, View, ImageBackground } from "react-native";

export default function Frame({
  children,
  background,
  ratio,
  zoom = 1.08,
  heightPercent = 0.96,  // default 96%
  paddingH = 28,
  paddingV = 18,
}) {
  return (
    <View style={styles.outer}>
      <ImageBackground
        source={background}
        style={[
          styles.frame,
          {
            height: `${heightPercent * 100}%`,
            aspectRatio: ratio,
            transform: [{ scale: zoom }],
          },
        ]}
        resizeMode="contain"
      >
        <View style={[styles.safe, { paddingHorizontal: paddingH, paddingVertical: paddingV }]}>
          {children}
        </View>
        <StatusBar style="light" />
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: "#111",
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {overflow: "hidden",},
  safe: {
    flex: 1,
    justifyContent: "center",
  },
});
