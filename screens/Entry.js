import { StyleSheet, View, Text, Pressable, Image, ScrollView } from "react-native";
import Frame from "../components/Frame";
import PillButton from "../components/PillButton";
import { useEffect, useMemo, useState } from "react";
import sprites from "../assets/pokemon/index";
import Papa from "papaparse";
import { Asset } from "expo-asset";

// --- type effectiveness helpers (create this file as shown below) ---
import {
  buildTypeChartMap,
  getAllAttackTypes,
  calcWeakResGrouped,
  formatWeaknesses,
  formatResistances,
} from "../utils/typeEffectiveness";

const entryBg = require("../assets/background/pokedex_swsh_template.jpg");
const ENTRY_RATIO = 4 / 3;

const placeholderSprite = require("../assets/pokemon/decamark.png");

// Cache across navigations so you don't reload CSV every time
let TYPE_CHART_CACHE = null;

export default function EntryScreen({ route, navigation }) {
  const [selectedMult, setSelectedMult] = useState(null); // null or one of: 8x,4x,2x,0x,0.5x,0.25x,0.125x

  const id = route?.params?.id ?? "???";
  const pokemonName = route?.params?.name ?? "Placeholder";
  const pokemonCategory = route?.params?.category ?? "Placeholder";
  const pokemonHeight = route?.params?.height ?? "0.0m";
  const pokemonWeight = route?.params?.weight ?? "0.0kg";
  const types = route?.params?.types ?? []; // ["FIRE","MONKE"] etc.
  const nationalDex = route?.params?.nationalDex ?? route?.params?.national ?? "";

  // pick sprite: try nationalDex -> id -> decamark -> placeholder
  const idKey = String(nationalDex ?? "").trim() || String(id ?? "").replace(/^0+/, "");
  const spriteSource = (idKey && sprites[idKey]) || sprites["decamark"] || placeholderSprite;

  const [chartReady, setChartReady] = useState(false);
  const [grouped, setGrouped] = useState(null);

  // Load edge-list CSV once
  useEffect(() => {
    let alive = true;

    async function loadTypeChart() {
      if (TYPE_CHART_CACHE) {
        if (alive) setChartReady(true);
        return;
      }

      // Your file name (with spaces) — must match exactly
      const asset = Asset.fromModule(
        require("../assets/data/too_many_types_2.csv")
      );
      await asset.downloadAsync();

      const res = await fetch(asset.uri);
      const csvText = await res.text();

      const parsed = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
      });

      // Map your CSV columns (adjust if your headers differ)
      const edges = (parsed.data || [])
        .map((r) => ({
          Attacking: r["Attacking"] ?? r["ATTACKING"] ?? r["attack"] ?? r["ATK"],
          Defending: r["Defending"] ?? r["DEFENDING"] ?? r["defend"] ?? r["DEF"],
          Effectiveness:
            r["Effectiveness"] ?? r["EFFECTIVENESS"] ?? r["eff"] ?? r["MULT"],
        }))
        .filter(
          (r) =>
            r.Attacking &&
            r.Defending &&
            r.Effectiveness !== undefined &&
            r.Effectiveness !== null &&
            String(r.Effectiveness).trim() !== ""
        );

      const chartMap = buildTypeChartMap(edges);
      const attackTypes = getAllAttackTypes(edges);

      TYPE_CHART_CACHE = { chartMap, attackTypes };

      if (alive) setChartReady(true);
    }

    loadTypeChart().catch((e) => {
      console.error("Failed to load type chart CSV", e);
      if (alive) setChartReady(false);
    });

    return () => {
      alive = false;
    };
  }, []);

  // Recompute grouped results whenever types change OR chart becomes ready
  useEffect(() => {
    if (!chartReady || !TYPE_CHART_CACHE) return;

    const { chartMap, attackTypes } = TYPE_CHART_CACHE;
    const g = calcWeakResGrouped(chartMap, attackTypes, types);
    setGrouped(g);
  }, [chartReady, types]);

  // Decide the text shown in your white info box
  const panelText = useMemo(() => {
    if (!chartReady) return "Loading type chart…";
    if (!grouped) return "—";

    // If no specific multiplier selected, prompt the user
    if (!selectedMult) return "Select a multiplier button.";

    // Only show the selected multiplier line (remove the header to save space)
    const w = grouped?.weaknesses ?? {};
    const r = grouped?.resistances ?? {};
    const arr = (w[selectedMult] || r[selectedMult] || []);

    if (arr.length) return `${selectedMult}: ${arr.join(", ")}`;
    return "—";
  }, [chartReady, grouped, selectedMult]);

  return (
    <Frame background={entryBg} ratio={ENTRY_RATIO} paddingH={0} paddingV={0}>
      {/* HUD overlay for header text */}
      <View style={styles.hud} pointerEvents="none">
        <View style={styles.headerRow}>
          <Text style={styles.tmtTitle} numberOfLines={1}>
            Too Many Types
          </Text>
          <Text style={styles.dexNumber} numberOfLines={1}>
            #{String(id).padStart(3, "0")}
          </Text>
          <Text style={styles.pokemonCategory} numberOfLines={1}>
            {pokemonCategory} Pokemon
          </Text>
          <Text style={styles.nameInBar} numberOfLines={1} ellipsizeMode="tail">
            {pokemonName}
          </Text>
        </View>

        {/* Sprite area */}
        <View style={styles.spriteBox}>
          <Image source={spriteSource} style={styles.sprite} />
        </View>

        {/* Types pill row (from route params) */}
        <View style={styles.typeCell}>
          <View style={styles.typeWrap}>
            {types.length === 0 ? (
              <Text style={styles.typePlaceholder}>—</Text>
            ) : (
              types.map((t) => (
                <View key={t} style={styles.typePill}>
                  <Text style={styles.typeText} numberOfLines={1}>
                    {t}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
        
        <Text style={styles.pokemonHeight} numberOfLines={1}>
          {pokemonHeight}
        </Text>

        <Text style={styles.pokemonWeight} numberOfLines={1}>
          {pokemonWeight}
        </Text>

      </View>

      {/* Info panel (big white box overlay text) */}
      <View style={styles.infoPanel}>
        <ScrollView style={styles.infoScroll} contentContainerStyle={styles.infoScrollContent}>
          <Text style={styles.infoText}>{panelText}</Text>
        </ScrollView>
      </View>

      {/* Pills (clickable) */}
      <View style={styles.bottomRightPills}>
        {[
          "8x",
          "4x",
          "2x",
          "0x",
          "0.5x",
          "0.25x",
          "0.125x",
        ].map((k) => (
          <PillButton
            key={k}
            label={k}
            active={selectedMult === k}
            onPress={() => setSelectedMult((s) => (s === k ? null : k))}
          />
        ))}
      </View>

      {/* Back button */}
      <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>Back</Text>
      </Pressable>
    </Frame>
  );
}

const styles = StyleSheet.create({
  hud: {
    ...StyleSheet.absoluteFillObject,
  },

  headerRow: {
    position: "absolute",
    left: 50,
    top: 65,
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    maxWidth: 520,
  },

  tmtTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "800",
    maxWidth: 180,
  },

  dexNumber: {
    left: 65,
    top: 2,
    color: "white",
    fontSize: 12,
    fontWeight: "900",
    width: 70,
    textAlign: "left",
  },

  nameInBar: {
    position: "absolute",
    left: 280,
    top: 10,
    color: "white",
    fontSize: 12,
    fontWeight: "800",
    flexShrink: 1,
    maxWidth: 220,
  },

  pokemonCategory: {
    position: "absolute",
    left: 180,
    top: 53,
    color: "rgba(0,0,0,0)",
    fontSize: 20,
    fontWeight: "500",
  },

  pokemonHeight: {
    position: "absolute",
    left: 355,
    top: 178,
    color: "rgba(0,0,0,0)",
    fontSize: 12,
    fontWeight: "500",
  },

  pokemonWeight: {
    position: "absolute",
    left: 355,
    top: 205,
    color: "rgba(0,0,0,0)",
    fontSize: 12,
    fontWeight: "500",
  },

  spriteBox: {
    position: "absolute",
    left: 50,
    top: 130,
    width: 160,
    height: 160,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },

  sprite: {
    width: "92%",
    height: "92%",
    resizeMode: "contain",
  },

  backBtn: {
    position: "absolute",
    left: 20,
    bottom: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    zIndex: 10,
    elevation: 10,
  },
  backText: {
    color: "white",
    fontWeight: "700",
  },

  typeCell: {
    top: 142,
    left: 350,
    width: 220,
    height: 40,
    justifyContent: "center",
  },

  typeWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 1,
    alignItems: "center",
  },

  typePill: {
    paddingHorizontal: 5,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.35)",
    maxWidth: "100%",
  },

  typeText: {
    color: "white",
    fontWeight: "700",
    fontSize: 7,
  },

  typePlaceholder: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    fontWeight: "600",
  },

  infoPanel: {
    position: "absolute",
    left: 220,
    top: 240,
    width: 250,
    height: 70,
    padding: 10,
    justifyContent: "flex-start",
  },

  infoText: {
    color: "#222",
    fontSize: 8,
    fontWeight: "600",
    textAlign: "left",
    lineHeight: 16,
    flexWrap: "wrap",
  },

  bottomRightPills: {
    position: "absolute",
    left: 208,
    top: 310,
    flexDirection: "row",
    gap: 5,
  },
  infoScroll: {
    flex: 1,
  },
  infoScrollContent: {
    paddingRight: 6,
  },
});