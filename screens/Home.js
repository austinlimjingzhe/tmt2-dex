// screens/Home.js
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, Text, Alert } from "react-native";
import Papa from "papaparse";
import { Asset } from "expo-asset";
import { Dropdown } from "react-native-element-dropdown";

import Frame from "../components/Frame.js";
import SquareButton from "../components/SquareButton.js";

const homeBg = require("../assets/background/pokedex_swsh_home.jpg");
const FRAME_RATIO = 4 / 3; // adjust if your frame is not 4:3

export default function HomeScreen({ navigation }) {
  const dropdownRef = useRef(null);

  const [options, setOptions] = useState([]); // [{ label, value, name }]
  const [selected, setSelected] = useState("");
  const [selectedName, setSelectedName] = useState("");
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedHeight, setSelectedHeight] = useState("");
  const [selectedWeight, setSelectedWeight] = useState("");

  // Load CSV once on mount and populate searchable dropdown
  useEffect(() => {
    let isMounted = true;

    async function loadDexCsv() {
      // CSV path: assets/data/tmt_dex.csv
      const asset = Asset.fromModule(require("../assets/data/TMT_Dex.csv"));
      await asset.downloadAsync();

      const res = await fetch(asset.uri);
      const csvText = await res.text();

      const parsed = Papa.parse(csvText, {
        header: true, // expects headers like: Dex, Name, ...
        skipEmptyLines: true,
      });

      const rows = (parsed.data || [])
        .map((r) => {
          const dexRaw = r["Dex"] ?? r["dex"] ?? r["DEX"];
          const nameRaw = r["Name"] ?? r["name"] ?? r["NAME"];
          const categoryRaw = r["Category"] ?? r["category"] ?? r["CATEGORY"];
          const heightRaw = r["Height"] ?? r["height"] ?? r["HEIGHT"];
          const weightRaw = r["Weight"] ?? r["weight"] ?? r["WEIGHT"];

          const dexNum = Number(String(dexRaw ?? "").trim());
          const name = String(nameRaw ?? "").trim();
          const natRaw = r["National Dex"] ?? r["National_Dex"] ?? r["national dex"] ?? r["national_dex"] ?? r["NATIONAL DEX"] ?? "";

          const t1 = String(r["Type 1"] ?? "").trim();
          const t2 = String(r["Type 2"] ?? "").trim();
          const t3 = String(r["Type 3"] ?? "").trim();
          
          const types = [t1, t2, t3].filter(Boolean);

          if (!dexNum || !name) return null;

          const dex3 = String(dexNum).padStart(3, "0");
          return {
            label: `${dex3} — ${name}`,
            value: String(dexNum), // or dex3 if you want "001" everywhere
            name,
            types,
            category: String(categoryRaw ?? "").trim(),
            height: String(heightRaw ?? "").trim(),
            weight: String(weightRaw ?? "").trim(),
            nationalDex: String(natRaw ?? "").trim(),
          };
        })
        .filter(Boolean);

      rows.sort((a, b) => Number(a.value) - Number(b.value));

      if (isMounted) {
        setOptions(rows);
      }
    }

    loadDexCsv().catch((e) => {
      console.error(e);
      Alert.alert("CSV load failed", "Could not load assets/data/TMT_Dex.csv");
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const canGo = useMemo(() => Boolean(selected), [selected]);

  return (
    <Frame background={homeBg} ratio={FRAME_RATIO}>
      <Text style={styles.title}>Too Many Types Pokédex</Text>

      <View style={styles.dropdownWrap}>
        <Dropdown
          ref={dropdownRef}
          style={styles.dropdown}
          containerStyle={styles.dropdownContainer}
          placeholderStyle={styles.placeholderStyle}
          selectedTextStyle={styles.selectedTextStyle}
          inputSearchStyle={styles.inputSearchStyle}
          itemTextStyle={styles.itemTextStyle}
          activeColor={"rgba(255,255,255,0.08)"}

          data={options}
          search
          autoFocus={true}
          keyboardAvoiding
          maxHeight={320}
          labelField="label"
          valueField="value"
          searchPlaceholder="Search Pokémon..."
          placeholder="Select a Pokémon..."
          value={selected}

          onChange={(item) => {
            setSelected(item.value);
            setSelectedName(item.name);
            setSelectedCategory(item.category ?? "");
            setSelectedHeight(item.height ?? "");
            setSelectedWeight(item.weight ?? "");
            setSelectedTypes(item.types ?? []);
                    
            // close dropdown
            setTimeout(() => {
              dropdownRef.current?.close?.();
            }, 0);
          }}
        />
      </View>

      <View style={styles.buttonRow}>
        <SquareButton
          label="Search"
          onPress={() => {
            if (!canGo) {
              Alert.alert("Pick something first", "Select a Pokémon first.");
              return;
            }
            const opt = options.find((o) => String(o.value) === String(selected));
            const nameToSend = opt?.name ?? selectedName ?? "";
            const typesToSend = opt?.types ?? [];
            const categoryToSend = opt?.category ?? "";
            const heightToSend = opt?.height ?? "";
            const weightToSend = opt?.weight ?? "";
            const nationalToSend = opt?.nationalDex ?? "";
            navigation.navigate("Entry", { 
              id: selected, 
              name: nameToSend, 
              types: typesToSend,
              category: categoryToSend,
              height: heightToSend,
              weight: weightToSend,
              nationalDex: nationalToSend,
            });
          }}
        />
        {/*
        <SquareButton label="Camera" onPress={() => navigation.navigate("Camera")} />
        */}
      </View>
    </Frame>
  );
}

const styles = StyleSheet.create({
  title: {
    textAlign: "center",
    color: "white",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 14,
  },

  dropdownWrap: {
    marginBottom: 16,
  },

  dropdown: {
    height: 54,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: "rgba(0,0,0,0.55)",
  },

  dropdownContainer: {
    borderRadius: 12,
    backgroundColor: "#1b1b1b",
    borderColor: "rgba(255,255,255,0.12)",
  },

  placeholderStyle: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 16,
  },

  selectedTextStyle: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },

  inputSearchStyle: {
    height: 40,
    color: "white",
    backgroundColor: "#2a2a2a",
    borderRadius: 10,
    paddingHorizontal: 10,
  },

  itemTextStyle: {
    color: "white",
    fontSize: 16,
  },

  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
  },
});
