import { Pressable, StyleSheet, Text } from "react-native";

export default function SquareButton({ label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.squareBtn,
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
      ]}
    >
      <Text style={styles.squareBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  squareBtn: {
    width: 110,
    height: 110,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  squareBtnText: {
    color: "white",
    fontSize: 26,
    fontWeight: "800",
  },
});
