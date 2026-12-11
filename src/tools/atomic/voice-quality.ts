import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ApiClient } from "../../client.js";
import { translateError } from "../../errors.js";
import { ok, ANALYSIS_TOOL, GENERIC_OUTPUT_SCHEMA } from "../../utils/mcp.js";
import { audioPath, gender, age, AVQI_VERSION, AVQI_SAMPLE_RATE } from "../../schemas/common.js";

export function registerVoiceQualityTools(server: McpServer, client: ApiClient): void {
  // ── AVQI ────────────────────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_avqi",
    "Calculate the Acoustic Voice Quality Index (AVQI), a clinically validated dysphonia score. " +
    "AVQI combines acoustic parameters from a sustained vowel AND connected speech (concatenated). " +
    "AVQI version is chosen automatically from the patient language (nl → v02.03; en/fr/es/de/it → v03.01). " +
    "A cut-off only holds for the language, text and version of its validation study: read " +
    "vocametrix://thresholds/avqi before interpreting the score. No validated severity bands exist; " +
    "a score below the cut-off does not rule out dysphonia. " +
    "BEFORE CALLING: (1) Ask for or infer the patient language (en/fr/nl/es/de/it). " +
    "(2) Show the user the correct connected speech sentence for that language " +
    "(read vocametrix://recording-guide to get it) and ask them to record it. " +
    "(3) Confirm they also have a sustained /a/ vowel recording of 5+ s. " +
    "Only call once both recordings are confirmed ready.",
    {
      sustainedVowelPath: audioPath.describe("Sustained vowel WAV file (/a/ held 5+ s)"),
      connectedSpeechPath: audioPath.describe("Connected speech WAV file — patient reads the language-specific reference sentence (see vocametrix://recording-guide)"),
      language: z.enum(["en", "fr", "nl", "es", "de", "it"]).describe("Patient language — determines AVQI version and the reference sentence for connected speech"),
    },
    ANALYSIS_TOOL,
    async ({ sustainedVowelPath, connectedSpeechPath, language }) => {
      try {
        const svId = await client.uploadFileId(sustainedVowelPath);
        const csId = await client.uploadFileId(connectedSpeechPath);
        const version = AVQI_VERSION[language] ?? "v03.01";
        const result = await client.get("/api/calculate-avqi", {
          svFileId: svId,
          csFileId: csId,
          version,
          ...(AVQI_SAMPLE_RATE[language] ? { sampleRate: AVQI_SAMPLE_RATE[language] } : {}),
        });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });

  // ── DSI ─────────────────────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_dsi",
    "Calculate the Dysphonia Severity Index (DSI). " +
    "DSI > 1.6 = normal voice; DSI < –1.6 = severe dysphonia. " +
    "Requires a sustained vowel WAV file plus voice-range parameters (MPT, F0 range, minimum intensity). " +
    "BEFORE CALLING: Confirm the user has a sustained vowel recording " +
    "(/a/ held at comfortable pitch for 3+ s, minimal background noise). " +
    "If not, explain what it is and ask them to record one. " +
    "Do not pass connected speech or conversational audio.",
    {
      sustainedVowelPath: audioPath.describe("Sustained vowel WAV file"),
      mpt: z.number().positive().describe("Maximum Phonation Time in seconds"),
      maximumF0: z.number().positive().describe("Highest fundamental frequency in Hz"),
      minimumIntensity: z.number().describe("Softest intensity in dB SPL"),
      patientAge: age,
      patientGender: gender,
      version: z.string().optional().default("v01").describe("Algorithm version (default: 'v01')"),
    },
    ANALYSIS_TOOL,
    async ({ sustainedVowelPath, mpt, maximumF0, minimumIntensity, patientAge, patientGender, version }) => {
      try {
        const svId = await client.uploadFileId(sustainedVowelPath);
        const result = await client.get("/api/calculate-dsi", {
          svFileId: svId,
          mpt: String(mpt),
          maximumF0: String(maximumF0),
          minimumIntensity: String(minimumIntensity),
          age: String(patientAge),
          gender: patientGender,
          version: version ?? "v01",
        });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });

  // ── CPP ─────────────────────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_cpp",
    "Calculate Cepstral Peak Prominence (CPP) from a sustained vowel. " +
    "Higher CPP = better voice quality. No universal cut-off: report the value descriptively. " +
    "Clinically sensitive to breathiness and hoarseness. " +
    "BEFORE CALLING: Confirm the user has a sustained vowel recording " +
    "(/a/ held at comfortable pitch for 3+ s, minimal background noise). " +
    "If not, explain what it is and ask them to record one. " +
    "Do not pass connected speech or conversational audio.",
    {
      sustainedVowelPath: audioPath.describe("Sustained vowel /a/ WAV file (/a/ held 3+ s at comfortable pitch)"),
    },
    ANALYSIS_TOOL,
    async ({ sustainedVowelPath }) => {
      try {
        const svId = await client.uploadFileId(sustainedVowelPath);
        const result = await client.get("/api/calculate-cpp", { svFileId: svId });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });

  // ── HNR ─────────────────────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_hnr",
    "Calculate multi-band Harmonics-to-Noise Ratio (HNR) across frequency bands (80–8000 Hz) " +
    "with age- and gender-specific norms. Higher HNR = cleaner voice. " +
    "HNR has no universal cut-off: report the values descriptively. Requires a sustained vowel. " +
    "BEFORE CALLING: Confirm the user has a sustained vowel recording " +
    "(/a/ held at comfortable pitch for 3+ s, minimal background noise). " +
    "If not, explain what it is and ask them to record one. " +
    "Do not pass connected speech or conversational audio.",
    {
      sustainedVowelPath: audioPath.describe("Sustained vowel /a/ WAV file (/a/ held 3+ s at comfortable pitch)"),
      patientAge: age,
      patientGender: gender,
    },
    ANALYSIS_TOOL,
    async ({ sustainedVowelPath, patientAge, patientGender }) => {
      try {
        const svId = await client.uploadFileId(sustainedVowelPath);
        const result = await client.get("/api/calculate-hnr-multiband", {
          svFileId: svId,
          age: String(patientAge),
          gender: patientGender,
        });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });

  // ── Jitter / Shimmer ────────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_jitter_shimmer",
    "Calculate jitter (period perturbation, PPQ5) and shimmer (amplitude perturbation) from a sustained vowel. " +
    "The 1.04% jitter and 3.81% shimmer references belong to MDVP, not Praat: " +
    "do not label these values normal or abnormal, describe them. " +
    "BEFORE CALLING: Confirm the user has a sustained vowel recording " +
    "(/a/ held at comfortable pitch for 3+ s, minimal background noise). " +
    "If not, explain what it is and ask them to record one. " +
    "Do not pass connected speech or conversational audio.",
    {
      sustainedVowelPath: audioPath.describe("Sustained vowel /a/ WAV file (/a/ held 3+ s at comfortable pitch)"),
    },
    ANALYSIS_TOOL,
    async ({ sustainedVowelPath }) => {
      try {
        const svId = await client.uploadFileId(sustainedVowelPath);
        const result = await client.get("/api/jitter-shimmer", { svFileId: svId });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });

  // ── VRP / Ambitus ────────────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_voice_range_profile",
    "Calculate the vocal range (ambitus) from a glissando recording. " +
    "Returns the F0 range (lowest to highest pitch) in Hz, semitones and octaves. It measures pitch only, not intensity, " +
    "so it is not a full Voice Range Profile (phonetogram). " +
    "Useful for singers and voice rehabilitation assessment. " +
    "BEFORE CALLING: Confirm the user has a glissando recording — a continuous pitch sweep " +
    "from their lowest to highest comfortable pitch on any vowel, without stopping (5–10 s). " +
    "If not, explain what a glissando is and ask them to record one.",
    {
      glissandoPath: audioPath.describe("Glissando (pitch sweep) WAV recording"),
      patientAge: age.default(30),
      patientGender: gender.default("1"),
    },
    ANALYSIS_TOOL,
    async ({ glissandoPath, patientAge, patientGender }) => {
      try {
        const svId = await client.uploadFileId(glissandoPath);
        const result = await client.get("/api/calculate-ambitus", {
          svFileId: svId,
          age: String(patientAge),
          gender: patientGender,
        });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });

  // ── Prosody Similarity ───────────────────────────────────────────────────────
  server.tool(
    "vocametrix_calculate_prosody_similarity",
    "Compare prosodic patterns between a model (reference) recording and a learner recording. " +
    "Returns similarity scores for pitch contour, intensity, duration, and pause patterns. " +
    "Useful for accent coaching, speech imitation training, and L2 pronunciation. " +
    "BEFORE CALLING: Confirm the user has TWO recordings — a model (reference/teacher) " +
    "recording and a learner recording of the same passage, both as natural speech WAV files. " +
    "If not, ask the user to provide or record both before proceeding.",
    {
      modelPath: audioPath.describe("Model (reference/teacher) WAV recording"),
      learnerPath: audioPath.describe("Learner (student) WAV recording to compare"),
    },
    ANALYSIS_TOOL,
    async ({ modelPath, learnerPath }) => {
      try {
        const modelId = await client.uploadFileId(modelPath);
        const learnerId = await client.uploadFileId(learnerPath);
        const result = await client.get("/api/calculate-prosody-similarity", {
          svFileId: modelId,
          csFileId: learnerId,
        });
        return ok(result);
      } catch (e) { return translateError(e); }
    },
  ).update({ outputSchema: GENERIC_OUTPUT_SCHEMA });
}
