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
  Button,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";

import api from "../src/services/api";
import { Bold } from "lucide-react-native";

interface DigimonSkill {
  id_skill: number;
  name: string;
  type: string;
  element: string;
  description: string;
  MP_Cost: number;
  learning: string;
}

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

  skills?: DigimonSkill[];

  attack_evs?: number;
  defense_evs?: number;
  speed_evs?: number;
  spirit_evs?: number;

  friendship?: number;
  id_digimon?: number;
}

export default function DigimonSheet() {
  const params = useLocalSearchParams<{ digimonId?: string }>();
  const digimonId = Number(params.digimonId);

  const router = useRouter();

  const [digimon, setDigimon] = useState<Digimon | null>(null);
  const [loading, setLoading] = useState(true);
  const [speciesList, setSpeciesList] = useState<any[]>([]);
  const [speciesSearch, setSpeciesSearch] = useState("");
  const [editVisible, setEditVisible] = useState(false);
  const [evolutions, setEvolutions] = useState<any[]>([]);
  const [preevolutions, setPreevolutions] = useState<any[]>([]);

  const [editData, setEditData] = useState({
    nickname: "",
    level: 1,
    atk_ev: 0,
    def_ev: 0,
    spe_ev: 0,
    spirit_ev: 0,
    friendship: 0,
    id_digimon: 0,
  });

  const fetchDigimon = async () => {
    try {
      setLoading(true);

      // PARTNER DIGIMON
      const res = await api.get(`/partner_digimon/${digimonId}`);
      const p = res.datos;

      // SPECIES DIGIMON
      const res2 = await api.get(`/digimon/${p.id_digimon}`);
      const d = res2.datos;

      setDigimon({
        ...d,

        nickname: p.nickname,
        level: p.level,

        attack_evs: p.atk_ev,
        defense_evs: p.def_ev,
        speed_evs: p.spe_ev,
        spirit_evs: p.spirit_ev,

        friendship: p.friendship,
        id_digimon: d.id,

        skills: d.skills || [],
      });

    } catch (err) {
      console.log("Error fetching digimon:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSpeciesList = async () => {
  try {
    const res = await api.get("/digimon");
    setSpeciesList(Array.isArray(res?.datos) ? res.datos : []);
  } catch (err) {
    console.log("Error fetching species:", err);
    setSpeciesList([]);
  }
};

const fetchEvolutions = async () => {
  try {
    const res = await api.get(`/digimon_evolution/base/${digimon?.id_digimon}`);
    setEvolutions(Array.isArray(res?.datos) ? res.datos : []);
  } catch (err) {
    console.log("Error fetching evolutions:", err);
    setEvolutions([]);
  }
};


const fetchPreEvolutions = async () => {
  try {
    const res = await api.get(`/digimon_evolution/new/${digimon?.id_digimon}`);
    setPreevolutions(res.datos || []);
  } catch (err) {
    console.log(err);
  }
};

  const getDigimonName = (id: number) => {
  return speciesList.find((d) => d.id === id)?.name || `#${id}`;
};

const evolutionOptions = [
    ...(preevolutions || []).map((e) => ({
      id: e.base_digimon_id,
      label: `${getDigimonName(e.base_digimon_id)} (Prev)`,
    })),
    ...(evolutions || []).map((e) => ({
      id: e.new_digimon_id,
      label: `${getDigimonName(e.new_digimon_id)} (Next)`,
    })),
  ];


  const openEditModal = () => {
    if (!digimon) return;

    setEditData({
      nickname: digimon.nickname || "",
      level: digimon.level,

      atk_ev: digimon.attack_evs || 0,
      def_ev: digimon.defense_evs || 0,
      spe_ev: digimon.speed_evs || 0,
      spirit_ev: digimon.spirit_evs || 0,

      friendship: digimon.friendship || 0,

      id_digimon: digimon.id,
    });

    setEditVisible(true);
  };

  const saveEdit = async () => {
    try {
      await api.put(`/partner_digimon/${digimonId}`, editData);

      setDigimon(prev =>
        prev
          ? {
              ...prev,
              ...editData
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

  useEffect(() => {
  if (!digimon?.id_digimon) return;

  fetchEvolutions();
  fetchPreEvolutions();
}, [digimon?.id_digimon]);

  if (!digimonId) {
    return (
      <Text style={styles.error}>
        No se ha seleccionado ningún Digimon
      </Text>
    );
  }

  if (loading) {
    return (
      <ActivityIndicator
        size="large"
        color="#0ff"
        style={{ marginTop: 40 }}
      />
    );
  }

  if (!digimon) {
    return (
      <Text style={styles.error}>
        No se encontraron datos del Digimon
      </Text>
    );
  }

  return (
    <LinearGradient
      colors={["#0a0e1f", "#1a2342", "#2d3561"]}
      style={{ flex: 1 }}
    >

      {/* CLOSE */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 10,
          padding: 8,
          backgroundColor: "rgba(0,0,0,0.5)",
          borderRadius: 6
        }}
      >
        <Text
          style={{
            color: "#0ff",
            fontWeight: "bold"
          }}
        >
          Close
        </Text>
      </TouchableOpacity>

      {/* EDIT */}
      <TouchableOpacity
        onPress={openEditModal}
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          zIndex: 10,
          padding: 8,
          backgroundColor: "rgba(0,0,0,0.5)",
          borderRadius: 6
        }}
      >
        <Text
          style={{
            color: "#0ff",
            fontWeight: "bold"
          }}
        >
          Edit
        </Text>
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32
        }}
      >

        {/* HEADER */}
        <View
          style={{
            alignItems: "center",
            paddingVertical: 12
          }}
        >
          <Text style={styles.digimonName}>
            {digimon.nickname?.toUpperCase()}
          </Text>

          <Text style={styles.digimonSpecies}>
            (Lv {digimon.level} {digimon.name})
          </Text>

          <Text style={styles.subHeaderSmall}>
            Attribute: {digimon.attribute} | Element: {digimon.element}
          </Text>

          <Text style={styles.subHeaderSmall}>
            Growth Phase: {digimon.growth_phase}
          </Text>
        </View>

        {/* HP/SP */}
        <View
          style={{
            flexDirection: "row",
            marginBottom: 4
          }}
        >
          <StatBox
            label="HP"
            value={digimon.health_points}
            level={digimon.level}
            color="#f9a"
          />

          <StatBox
            label="SP"
            value={digimon.skill_points}
            level={digimon.level}
            color="#39f"
          />
        </View>

        {/* ATK/DEF */}
        <View
          style={{
            flexDirection: "row",
            marginBottom: 4
          }}
        >
          <StatBox2
            label="ATK"
            value1={digimon.attack}
            value2={digimon.attack_evs}
            level={digimon.level}
            color="#f90"
          />

          <StatBox2
            label="DEF"
            value1={digimon.defense}
            value2={digimon.defense_evs}
            level={digimon.level}
            color="#0f0"
          />
        </View>

        {/* SPIRIT/SPD */}
        <View
          style={{
            flexDirection: "row",
            marginBottom: 16
          }}
        >
          <StatBox2
            label="SPIRIT"
            value1={digimon.spirit}
            value2={digimon.spirit_evs}
            level={digimon.level}
            color="#90f"
          />

          <StatBox2
            label="SPD"
            value1={digimon.speed}
            value2={digimon.speed_evs}
            level={digimon.level}
            color="#ff0"
          />
        </View>

        {/* FRIENDSHIP */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 16
          }}
        >
          <View style={styles.card}>
            <Text style={styles.cardLabel}>
              Friendship
            </Text>

            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${digimon.friendship}%`
                  }
                ]}
              />
            </View>

            <Text style={styles.progressText}>
              {digimon.friendship}%
            </Text>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            marginBottom: 16
          }}
        ></View>

        {/* SKILLS */}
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

        {/* EVOLUTION */}
        <View style={{ marginBottom: 16 }}>
          <View style={{ marginTop: 16 }}>
  <Text style={styles.label}>Devolutions</Text>

  {preevolutions.length === 0 ? (
    <Text style={{ color: "#fff", fontSize: 14, fontStyle: Bold}}>
      E G G
    </Text>
  ) : (
    preevolutions
      .sort((a, b) => a.slot - b.slot)
      .map((evo) => (
        <View key={evo.id_evo} style={styles.skillCard}>
          <Text style={{ color: "#0ff", fontWeight: "bold" }}>
            {getDigimonName(evo.base_digimon_id)}
          </Text>

          <Text style={{ color: "#aaa", fontSize: 12 }}>
            Condition: {evo.evo_condition}
          </Text>

          <Text style={{ color: "#f90", fontSize: 11 }}>
            Slot: {evo.slot}
          </Text>
        </View>
      ))
  )}
</View>

          <View style={{ marginTop: 16 }}>
  <Text style={styles.label}>Evolutions</Text>

  {evolutions.length === 0 ? (
    <Text style={{ color: "#fff", fontSize: 12 }}>
      No evolutions available
    </Text>
  ) : (
    evolutions
      .sort((a, b) => a.slot - b.slot)
      .map((evo) => (
        <View key={evo.id_evo} style={styles.skillCard}>
          <Text style={{ color: "#0ff", fontWeight: "bold" }}>
            {getDigimonName(evo.new_digimon_id)}
          </Text>

          <Text style={{ color: "#aaa", fontSize: 12 }}>
            Condition: {evo.evo_condition}
          </Text>

          <Text style={{ color: "#f90", fontSize: 11 }}>
            Slot: {evo.slot}
          </Text>
        </View>
      ))
  )}
</View>
        </View>

      </ScrollView>

      {/* EDIT MODAL */}
      <Modal
        visible={editVisible}
        animationType="slide"
        transparent
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.7)",
            padding: 16
          }}
        >
          <View
            style={{
              backgroundColor: "#1e2a4a",
              padding: 16,
              borderRadius: 12
            }}
          >
            <Text
              style={{
                color: "#0ff",
                fontWeight: "bold",
                marginBottom: 12,
                fontSize: 18
              }}
            >
              Edit Digimon
            </Text>

            {/* Nickname */}
            <Text
              style={[
                styles.cardLabel,
                { marginBottom: 4 }
              ]}
            >
              Nickname
            </Text>

            <TextInput
              placeholder="Nickname"
              value={editData.nickname}
              onChangeText={(t) =>
                setEditData((d) => ({
                  ...d,
                  nickname: t
                }))
              }
              style={{
                backgroundColor: "#fff",
                marginBottom: 12,
                padding: 8,
                borderRadius: 4
              }}
            />

            {/* ATK / DEF */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 12
              }}
            >
              <View
                style={{
                  flex: 1,
                  marginRight: 6
                }}
              >
                <Text style={styles.cardLabel}>
                  ATK EV
                </Text>

                <TextInput
                  placeholder="ATK EV"
                  keyboardType="numeric"
                  value={String(editData.atk_ev)}
                  onChangeText={(t) =>
                    setEditData((d) => ({
                      ...d,
                      atk_ev: Number(t)
                    }))
                  }
                  style={{
                    backgroundColor: "#fff",
                    padding: 8,
                    borderRadius: 4
                  }}
                />
              </View>

              <View
                style={{
                  flex: 1,
                  marginLeft: 6
                }}
              >
                <Text style={styles.cardLabel}>
                  DEF EV
                </Text>

                <TextInput
                  placeholder="DEF EV"
                  keyboardType="numeric"
                  value={String(editData.def_ev)}
                  onChangeText={(t) =>
                    setEditData((d) => ({
                      ...d,
                      def_ev: Number(t)
                    }))
                  }
                  style={{
                    backgroundColor: "#fff",
                    padding: 8,
                    borderRadius: 4
                  }}
                />
              </View>
            </View>

            {/* SPD / SPIRIT */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 12
              }}
            >
              <View
                style={{
                  flex: 1,
                  marginRight: 6
                }}
              >
                <Text style={styles.cardLabel}>
                  SPD EV
                </Text>

                <TextInput
                  placeholder="SPD EV"
                  keyboardType="numeric"
                  value={String(editData.spe_ev)}
                  onChangeText={(t) =>
                    setEditData((d) => ({
                      ...d,
                      spe_ev: Number(t)
                    }))
                  }
                  style={{
                    backgroundColor: "#fff",
                    padding: 8,
                    borderRadius: 4
                  }}
                />
              </View>

              <View
                style={{
                  flex: 1,
                  marginLeft: 6
                }}
              >
                <Text style={styles.cardLabel}>
                  SPIRIT EV
                </Text>

                <TextInput
                  placeholder="SPIRIT EV"
                  keyboardType="numeric"
                  value={String(editData.spirit_ev)}
                  onChangeText={(t) =>
                    setEditData((d) => ({
                      ...d,
                      spirit_ev: Number(t)
                    }))
                  }
                  style={{
                    backgroundColor: "#fff",
                    padding: 8,
                    borderRadius: 4
                  }}
                />
              </View>
            </View>

            {/* FRIENDSHIP */}
            <Text
              style={[
                styles.cardLabel,
                { marginBottom: 4 }
              ]}
            >
              Friendship (%)
            </Text>

            <TextInput
              placeholder="Friendship"
              keyboardType="numeric"
              value={String(editData.friendship)}
              onChangeText={(t) =>
                setEditData((d) => ({
                  ...d,
                  friendship: Number(t)
                }))
              }
              style={{
                backgroundColor: "#fff",
                marginBottom: 12,
                padding: 8,
                borderRadius: 4
              }}
            />

            {/* SPECIES */}
            <Text
              style={[
                styles.cardLabel,
                { marginBottom: 4 }
              ]}
            >
              Species ID
            </Text>

            <Text style={styles.cardLabel}>Species</Text>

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

<View
  style={{
    backgroundColor: "#fff",
    borderRadius: 4,
    marginBottom: 12,
  }}
>
  <Picker
    selectedValue={editData.id_digimon}
    onValueChange={(itemValue) =>
      setEditData((d) => ({
        ...d,
        id_digimon: Number(itemValue),
      }))
    }
  >
    <Picker.Item label="-- Select Species --" value={0} />
                        {evolutionOptions.map((opt) => (
              <Picker.Item
                key={opt.id}
                label={opt.label}
                value={opt.id}
              />
            ))}
  </Picker>
</View>
            {/* BUTTONS */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginTop: 12
              }}
            >
              <Button
                title="Cancel"
                onPress={() => setEditVisible(false)}
              />

              <Button
                title="Save"
                onPress={saveEdit}
              />
            </View>

          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

function StatBox({
  label,
  value,
  color,
  level
}: {
  label: string;
  value: number;
  color: string;
  level: number;
}) {
  return (
    <View style={styles.stat}>
      <Text
        style={{
          fontSize: 12,
          color
        }}
      >
        {label}
      </Text>

      <Text style={styles.statValue}>
        {value + 2 * level}
      </Text>
    </View>
  );
}

function StatBox2({
  label,
  value1,
  value2,
  color,
  level
}: {
  label: string;
  value1: number;
  value2: number;
  color: string;
  level: number;
}) {
  return (
    <View style={styles.stat}>
      <Text
        style={{
          fontSize: 12,
          color
        }}
      >
        {label}
      </Text>

      <Text style={styles.statValue}>
        {value1 + 2 * level} (+{value2})
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: {
    flex: 1,
    margin: 2,
    padding: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(0,255,255,0.3)",
    backgroundColor: "rgba(30,58,95,0.6)"
  },

  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff"
  },

  digimonName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0ff",
    textAlign: "center"
  },

  digimonSpecies: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#f90",
    textAlign: "center"
  },

  subHeaderSmall: {
    fontSize: 16,
    color: "#0f0",
    textAlign: "center"
  },

  label: {
    fontSize: 12,
    color: "#0ff"
  },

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

  error: {
    color: "#ff5555",
    textAlign: "center",
    marginTop: 40
  },

  card: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: "#0ff",
    borderRadius: 8,
    backgroundColor: "#1e2a4a"
  },

  cardLabel: {
    color: "#0ff",
    fontSize: 12
  },

  progressBarBackground: {
    height: 8,
    backgroundColor: "#0f1f35",
    borderRadius: 4
  },

  progressBarFill: {
    height: 8,
    backgroundColor: "rgb(248, 106, 29)"
  },

  progressText: {
    fontSize: 16,
    color: "rgb(248, 116, 54)",
    textAlign: "right",
    fontWeight: "bold"
  },
});