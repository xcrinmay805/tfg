import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Button
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Picker } from "@react-native-picker/picker";

import api from "../src/services/api";

/* ================= TYPES ================= */

interface Digimon {
  id: number;
  name: string;
  nickname?: string;
  level: number;

  health_points: number;
  skill_points: number;
  attack: number;
  defense: number;
  speed: number;
  spirit: number;

  growth_phase: string;
  attribute: string;
  element: string;

  family_tree?: number;

  attack_evs?: number;
  defense_evs?: number;
  speed_evs?: number;
  spirit_evs?: number;
}

interface DigimonSkill {
  id_skill: number;
  name: string;
  type: string;
  element: string;
  description: string;
  MP_Cost: number;
  learning: string;
}

interface Species {
  id: number;
  name: string;
}

/* ================= SCREEN ================= */

export default function DigimonSheet() {
  const params = useLocalSearchParams<{ digimonId?: string }>();
  const digimonId = Number(params.digimonId);
  const router = useRouter();

  const [digimon, setDigimon] = useState<Digimon | null>(null);
  const [loading, setLoading] = useState(true);
  const [speciesList, setSpeciesList] = useState<Species[]>([]);
  const [speciesSearch, setSpeciesSearch] = useState("");

  const [editVisible, setEditVisible] = useState(false);
  const [editData, setEditData] = useState({
    nickname: "",
    level: 1,
    atk_ev: 0,
    def_ev: 0,
    spe_ev: 0,
    spirit_ev: 0,
    id_digimon: 0,
  });

  const fetchDigimon = async () => {
    try {
      setLoading(true);

      // 1️⃣ OTHER DIGIMON (source of truth for level + EVs)
      const otherRes = await api.get(`/other_digimon/${digimonId}`);
      const other = otherRes.datos;

      // 2️⃣ SPECIES ID
      const speciesId = other.id_digimon;

      // 3️⃣ DIGIMON SPECIES
      const res2 = await api.get(`/digimon/${speciesId}`);
      const d = res2.datos;

      setDigimon({
        ...d,
        id: speciesId,
        nickname: other.nickname,
        level: other.level,

        attack_evs: other.atk_ev,
        defense_evs: other.def_ev,
        speed_evs: other.speed_ev,
        spirit_evs: other.spirit_ev,
      });
    } catch (err) {
      console.log("Error fetching digimon:", err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= EDIT ================= */

  const openEditModal = () => {
    if (!digimon) return;

    setEditData({
      nickname: digimon.nickname || "",
      level: digimon.level,
      atk_ev: digimon.attack_evs || 0,
      def_ev: digimon.defense_evs || 0,
      spe_ev: digimon.speed_evs || 0,
      spirit_ev: digimon.spirit_evs || 0,
      id_digimon: digimon.id,
    });

    setEditVisible(true);
  };

  const fetchSpeciesList = async () => {
  try {
    const res = await api.get("/digimon");
    const data = Array.isArray(res?.datos) ? res.datos : [];
    setSpeciesList(data); 
  } catch (err) {
    console.log("Error fetching species:", err);
    setSpeciesList([]);
  }
};

  const saveEdit = async () => {
    try {
      await api.put(`/other_digimon/${digimonId}`, editData);

      setDigimon(prev =>
        prev
          ? {
              ...prev,
              nickname: editData.nickname,
              level: editData.level,
              attack_evs: editData.atk_ev,
              defense_evs: editData.def_ev,
              speed_evs: editData.spe_ev,
              spirit_evs: editData.spirit_ev,
            }
          : prev
      );

      setEditVisible(false);
      await fetchDigimon();
    } catch (err) {
      console.log("Error al guardar cambios:", err);
    }
  };

  useEffect(() => {
    if (!digimonId) return;
    fetchDigimon();
    fetchSpeciesList();
  }, [digimonId]);

  /* ================= EVOLUTION ================= */

  const evolutionGraph: Record<string, { prev?: string[]; next?: string[] }> = {
    Fresh: { next: ["Rookie"] },
    Rookie: { prev: ["Fresh"], next: ["Champion", "GeoGreymon"] },
    Champion: { prev: ["Rookie"], next: ["Ultimate"] },
    Ultimate: { prev: ["Champion", "Greymon Azul"], next: ["Mega"] },
    Mega: { prev: ["Ultimate"] },
  };

  const renderPrevTree = (phases?: string[], visited: string[] = []): JSX.Element =>
    !phases ? <></> : (
      <>
        {[...phases].reverse().map((phase) => {
          if (!phase || visited.includes(phase)) return null;
          visited.push(phase);
          return (
            <View key={phase} style={{ paddingLeft: 8, marginVertical: 2 }}>
              <Text style={{ color: phase === digimon?.growth_phase ? "#0ff" : "#fff", fontWeight: "bold" }}>
                {phase}
              </Text>
              {renderPrevTree(evolutionGraph[phase]?.prev, visited)}
            </View>
          );
        })}
      </>
    );

  const renderNextTree = (phases?: string[], visited: string[] = []): JSX.Element =>
    !phases ? <></> : (
      <>
        {phases.map((phase) => {
          if (!phase || visited.includes(phase)) return null;
          visited.push(phase);
          return (
            <View key={phase} style={{ paddingLeft: 8, marginVertical: 2 }}>
              <Text style={{ color: phase === digimon?.growth_phase ? "#0ff" : "#fff", fontWeight: "bold" }}>
                {phase}
              </Text>
              {renderNextTree(evolutionGraph[phase]?.next, visited)}
            </View>
          );
        })}
      </>
    );

  /* ================= LOADING ================= */

  if (!digimonId)
    return <Text style={styles.error}>No se ha seleccionado ningún Digimon</Text>;

  if (loading)
    return <ActivityIndicator size="large" color="#0ff" style={{ marginTop: 40 }} />;

  if (!digimon)
    return <Text style={styles.error}>No se encontraron datos del Digimon</Text>;

  /* ================= UI (NO CHANGES) ================= */

  return (
    <LinearGradient colors={["#0a0e1f", "#1a2342", "#2d3561"]} style={{ flex: 1 }}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 10,
          padding: 8,
          backgroundColor: "rgba(0,0,0,0.5)",
          borderRadius: 6,
        }}
      >
        <Text style={{ color: "#0ff", fontWeight: "bold" }}>Close</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={openEditModal}
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          zIndex: 10,
          padding: 8,
          backgroundColor: "rgba(0,0,0,0.5)",
          borderRadius: 6,
        }}
      >
        <Text style={{ color: "#0ff", fontWeight: "bold" }}>Edit</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View style={{ alignItems: "center", paddingVertical: 12 }}>
          <Text style={styles.digimonName}>{digimon.name?.toUpperCase()}</Text>
          <Text style={styles.digimonSpecies}>
            (Lv {digimon.level})
          </Text>
          <Text style={styles.subHeaderSmall}>
            Attribute: {digimon.attribute} | Element: {digimon.element}
          </Text>
          <Text style={styles.subHeaderSmall}>
            Growth Phase: {digimon.growth_phase}
          </Text>
        </View>

        <View style={{ flexDirection: "row", marginBottom: 4 }}>
          <StatBox label="HP" value={digimon.health_points} level={digimon.level} color="#f9a" />
          <StatBox label="SP" value={digimon.skill_points} level={digimon.level} color="#39f" />
        </View>

        <View style={{ flexDirection: "row", marginBottom: 4 }}>
          <StatBox2 label="ATK" value1={digimon.attack} value2={digimon.attack_evs} level={digimon.level} color="#f90" />
          <StatBox2 label="DEF" value1={digimon.defense} value2={digimon.defense_evs} level={digimon.level} color="#0f0" />
        </View>

        <View style={{ flexDirection: "row", marginBottom: 16 }}>
          <StatBox2 label="SPIRIT" value1={digimon.spirit} value2={digimon.spirit_evs} level={digimon.level} color="#90f" />
          <StatBox2 label="SPD" value1={digimon.speed} value2={digimon.speed_evs} level={digimon.level} color="#ff0" />
        </View>

       <View style={{ marginBottom: 16 }}>
                 <Text style={styles.label}>
                   ◆ Skills
                 </Text>
       
                 {digimon.skills?.length ? (
                   digimon.skills.map((skill, i) => (
                     <View
                       key={i}
                       style={styles.skillCard}
                     >
       
                       {/* TOP */}
                       <View style={styles.skillHeader}>
                         <Text style={styles.skillName}>
                           {skill.name}
                         </Text>
       
                         <Text style={styles.skillMp}>
                           {skill.MP_Cost} MP
                         </Text>
                       </View>
       
                       {/* SUBTITLE */}
                       <Text style={styles.skillSubtitle}>
                         {skill.element} • {skill.type}
                       </Text>
       
                       {/* LEARNING */}
                       <Text style={styles.skillLearning}>
                         Learned: {skill.learning}
                       </Text>
       
                       {/* DESCRIPTION */}
                       <Text style={styles.skillDescription}>
                         {skill.description}
                       </Text>
       
                     </View>
                   ))
                 ) : (
                   <Text
                     style={{
                       color: "#fff",
                       fontSize: 12
                     }}
                   >
                     No skills yet
                   </Text>
                 )}
        </View>

        <View style={{ marginBottom: 16 }}>
          <Text style={[styles.label, { color: "#0ff" }]}>◆ Previous Stages</Text>
          {renderPrevTree(evolutionGraph[digimon.growth_phase]?.prev)}
          <Text style={[styles.label, { color: "#f90", marginTop: 8 }]}>◆ Next Stages</Text>
          {renderNextTree(evolutionGraph[digimon.growth_phase]?.next)}
        </View>
      </ScrollView>


      <Modal visible={editVisible} animationType="slide" transparent>
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  backgroundColor: "rgba(0,0,0,0.7)",
                  padding: 16,
                }}
              >
                <View
                  style={{
                    backgroundColor: "#1e2a4a",
                    padding: 16,
                    borderRadius: 12,
                  }}
                >
                  <Text
                    style={{
                      color: "#0ff",
                      fontWeight: "bold",
                      marginBottom: 12,
                      fontSize: 18,
                    }}
                  >
                    Edit Digimon
                  </Text>

                  <View style={{ marginBottom: 12 }}>
                    <Text style={styles.cardLabel}>Level</Text>
                    <TextInput 
                      placeholder="Level"
                      keyboardType="numeric"
                      value={String(editData.level)}
                      onChangeText={(t) =>
                        setEditData((d) => ({ ...d, level: Number(t) }))
                      }
                      style={{
                        backgroundColor: "#fff",
                        padding: 8,
                        borderRadius: 4,
                      }}
                    />
                  </View>

                  {/* EVs de 2 en 2 */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginBottom: 12,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 6 }}>
                      <Text style={styles.cardLabel}>
                        ATK EV
                      </Text>
                      <TextInput
                        placeholder="ATK EV"
                        keyboardType="numeric"
                        value={String(editData.atk_ev)}
                        onChangeText={(t) =>
                          setEditData((d) => ({ ...d, atk_ev: Number(t) }))
                        }
                        style={{
                          backgroundColor: "#fff",
                          padding: 8,
                          borderRadius: 4,
                        }}
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 6 }}>
                      <Text style={styles.cardLabel}>
                        DEF EV
                      </Text>
                      <TextInput
                        placeholder="DEF EV"
                        keyboardType="numeric"
                        value={String(editData.def_ev)}
                        onChangeText={(t) =>
                          setEditData((d) => ({ ...d, def_ev: Number(t) }))
                        }
                        style={{
                          backgroundColor: "#fff",
                          padding: 8,
                          borderRadius: 4,
                        }}
                      />
                    </View>
                  </View>
      
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginBottom: 12,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 6 }}>
                      <Text style={styles.cardLabel}>
                        SPD EV
                      </Text>
                      <TextInput
                        placeholder="SPD EV"
                        keyboardType="numeric"
                        value={String(editData.spe_ev)}
                        onChangeText={(t) =>
                          setEditData((d) => ({ ...d, spe_ev: Number(t) }))
                        }
                        style={{
                          backgroundColor: "#fff",
                          padding: 8,
                          borderRadius: 4,
                        }}
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 6 }}>
                      <Text style={styles.cardLabel}>
                        SPIRIT EV
                      </Text>
                      <TextInput
                        placeholder="SPIRIT EV"
                        keyboardType="numeric"
                        value={String(editData.spirit_ev)}
                        onChangeText={(t) =>
                          setEditData((d) => ({ ...d, spirit_ev: Number(t) }))
                        }
                        style={{
                          backgroundColor: "#fff",
                          padding: 8,
                          borderRadius: 4,
                        }}
                      />
                    </View>
                  </View>
      
                  <Text style={[styles.cardLabel, { marginBottom: 4 }]}>Species</Text>
                  {/* Buscador */}
                  <TextInput
                    placeholder="Search species..."
                    value={speciesSearch}
                    onChangeText={setSpeciesSearch}
                    style={{
                      backgroundColor: "#fff",
                      marginBottom: 8,
                      padding: 8,
                      borderRadius: 4,
                    }}
                  />
      
                  {/* Dropdown filtrado */}
                  <Picker
                    selectedValue={editData.id_digimon}
                    onValueChange={(itemValue) =>
                      setEditData((d) => ({ ...d, id_digimon: Number(itemValue) }))
                    }
                    style={{
                      backgroundColor: "#fff",
                      marginBottom: 12,
                      borderRadius: 4,
                    }}
                  >
                    <Picker.Item label="-- Select Species --" value={0} />
                    {speciesList
                      .filter((s) =>
                        s.name.toLowerCase().includes(speciesSearch.toLowerCase()),
                      )
                      .map((species) => (
                        <Picker.Item
                          key={species.id}
                          label={`${species.name} (#${species.id})`}
                          value={species.id}
                        />
                      ))}
                  </Picker>
      
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginTop: 12,
                    }}
                  >
                    <Button title="Cancel" onPress={() => setEditVisible(false)} />
                    <Button title="Save" onPress={saveEdit} />
                  </View>
                </View>
              </View>
            </Modal>
    </LinearGradient>
  );
}

/* ================= STATS ================= */

function StatBox({ label, value, color, level }: any) {
  return (
    <View style={styles.stat}>
      <Text style={{ fontSize: 12, color }}>{label}</Text>
      <Text style={styles.statValue}>{value + 2 * level}</Text>
    </View>
  );
}

function StatBox2({ label, value1, value2, color, level }: any) {
  const baseStat = value1 || 0;
  const evs = value2 || 0;
  const scaledStat = baseStat + 2 * level;

  return (
    <View style={styles.stat}>
      <Text style={{ fontSize: 12, color }}>{label}</Text>
      <Text style={styles.statValue}>
        {scaledStat} (+{evs})
      </Text>
    </View>
  );
}

/* ================= STYLES (UNCHANGED) ================= */

const styles = StyleSheet.create({
  stat: {
    flex: 1,
    margin: 2,
    padding: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(0,255,255,0.3)",
    backgroundColor: "rgba(30,58,95,0.6)",
  },
  statValue: { fontSize: 18, fontWeight: "bold", color: "#fff" },

  digimonName: { fontSize: 20, fontWeight: "bold", color: "#0ff", textAlign: "center" },
  digimonSpecies: { fontSize: 18, fontWeight: "bold", color: "#f90", textAlign: "center" },
  subHeaderSmall: { fontSize: 16, color: "#0f0", textAlign: "center" },

  label: { fontSize: 12, color: "#0ff" },

  skillBox: {
    borderWidth: 2,
    borderRadius: 6,
    padding: 6,
    marginBottom: 4,
    borderColor: "rgba(0,255,255,0.3)",
    backgroundColor: "rgba(30,58,95,0.6)",
  },

  error: { color: "#ff5555", textAlign: "center", marginTop: 40 },
  cardLabel: { color: "#0ff", fontSize: 12 },
  skillBox: {
    borderWidth: 2,
    borderRadius: 6,
    padding: 6,
    marginBottom: 4
  },

  skillText: {
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 4
  },

  skillCard: {
    backgroundColor: "rgba(20,30,50,0.9)",
    borderWidth: 1,
    borderColor: "rgba(0,255,255,0.25)",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },

  skillHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },

  skillName: {
    color: "#0ff",
    fontSize: 15,
    fontWeight: "bold",
  },

  skillMp: {
    color: "#f90",
    fontSize: 13,
    fontWeight: "bold",
  },

  skillSubtitle: {
    color: "#8ab4ff",
    fontSize: 12,
    marginBottom: 8,
  },

  skillLearning: {
    color: "#0f0",
    fontSize: 11,
    marginBottom: 6,
    fontStyle: "italic",
  },

  skillDescription: {
    color: "#ddd",
    fontSize: 13,
    lineHeight: 18,
  },
});