import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";

const THRESHOLDS: Record<string, string> = {
  avqi: `# AVQI reference cut-offs (Acoustic Voice Quality Index)

A cut-off only holds for the language, the text read, the AVQI version and the recording
conditions of its validation study. Say "above / below the cut-off validated in <study>",
never "pathological". A score below the cut-off does not rule out dysphonia.

## Cut-offs used by this server (text to read: vocametrix://recording-guide)

| Language | Version | Cut-off | Study | Sensitivity / specificity |
|---|---|---|---|---|
| French | v03.01 | > 2.33 | Pommée et al., J Voice 2020 (27 syllables, Liège) | 59.8 % / 100 % |
| US English | v03.01 | > 1.17 | Castillo-Allendes et al., J Clin Med 2023 (22 syllables) | 62 % / 95 % |
| German | v03.01 | > 1.85 | Barsties v. Latoszek et al., J Voice 2020 (27 syllables) | 72 % / 90 % |
| Italian | v03.01 | > 2.35 | Fantini et al., J Voice 2023 (25 syllables) | 90 % / 92 % |
| Spanish | v03.01 | > 3.4 | Vila-Rovira, Rev Logop Foniatr Audiol 2025 (2 sentences) | 81 % / 72 % |
| Dutch | v02.03 | no verdict | text of the validation not documented here | |

## Notes
- French: the study digitized its recordings at 11,025 Hz. This server computes the French
  AVQI at that rate; on synthetic voices the score is 0.5 to 1.1 lower there than at 44.1 kHz.
- English: validated on US English speakers only.
- Spanish: another validation (Delgado Hernández et al. 2018) found 2.28 with a different,
  33-syllable text. The cut-off above goes with the sentences of the recording guide.
- To our knowledge, no validated severity bands (mild / moderate / severe) exist for
  AVQI v03.01. Do not grade severity from the score.
- Meaningful change between two assessments: a drop of about 0.95 (Hosokawa et al.,
  Laryngoscope 2024).
- The 3 central seconds of the sustained vowel are analysed.
- Higher AVQI = worse overall voice quality.`,

  dsi: `# DSI Clinical Thresholds (Dysphonia Severity Index)

## Interpretation
- Normal voice:      DSI > 1.6
- Mild dysphonia:    DSI 0.0 to 1.6
- Moderate:          DSI -1.6 to 0.0
- Severe dysphonia:  DSI < -1.6

## Formula
DSI = 0.13 × MPT + 0.0053 × F0-High − 0.26 × I-Low − 1.18 × Jitter(%) + 12.4

Where:
- MPT = Maximum Phonation Time (seconds)
- F0-High = highest F0 in voice range profile (Hz)
- I-Low = softest intensity (dB SPL)
- Jitter = period perturbation quotient (%)

## Clinical notes
- Validated by Wuyts et al. (2000) on 387 patients
- Requires voice range profile measurements
- Sensitive to neuromuscular disorders, vocal fold paralysis`,

  cpp: `# CPP / CPPS reference (Cepstral Peak Prominence)

## Smoothed CPP (CPPS)
- Reference: 14.45 dB on a sustained /a/ (Murton et al.), with the settings of that study.
- A value on either side of it cannot establish or exclude a voice disorder.
  Say "below / above the Murton /a/ reference", never "normal" or "dysphonic".
- To our knowledge, no validated severity bands (mild / moderate / severe) exist for CPPS.

## CPP (unsmoothed, Praat)
- No universal cut-off: values depend on the task, the vowel and the analysis settings.
  Report the value and compare it with the same speaker's earlier measures.

## Clinical notes
- Higher CPP = stronger harmonic structure = better voice quality
- Sensitive to breathiness, hoarseness, and pressed phonation
- More sensitive than jitter/shimmer for continuous speech
- Can be measured on sustained vowels or running speech`,

  hnr: `# HNR reference (Harmonics-to-Noise Ratio, multi-band)

## Cut-offs
- HNR has no universal cut-off: published values are study-specific (task, vowel,
  analysis settings, population). To our knowledge, no validated cut-off exists for
  band HNR.
- Report the values descriptively and compare them with the same speaker's earlier
  measures. Do not classify them as normal or as mild / moderate / severe dysphonia.

## Clinical notes
- Multi-band HNR captures band-specific noise patterns
- Low HNR in low bands → breathy voice
- Low HNR in high bands → pressed/strained voice
- Age/gender norms differ: elderly voices typically show 2–4 dB lower HNR`,

  "jitter-shimmer": `# Jitter and Shimmer reference

## MDVP references
- Jitter 1.04 % and shimmer 3.81 % are references of MDVP (Kay Elemetrics), not of Praat.
- Do not assign a status (normal, mild, severe, pathological) to the Praat jitter or
  shimmer this server returns. Report the values descriptively and compare them with the
  same speaker's earlier measures.

## Clinical notes
- Elevated jitter → irregular vocal fold vibration → roughness perception
- Elevated shimmer → amplitude instability → hoarseness perception
- Both measures require quasi-periodic voicing (sustained vowels)
- Not reliable for severely aperiodic voices (use CPP or HNR instead)
- Reference: Teixeira & Gonçalves (2014), Dejonckere et al. (2001)`,

  gne: `# GNE reference (Glottal-to-Noise Excitation)

## Cut-offs
- GNE has no universal cut-off. Report the value descriptively; do not classify it as
  normal, borderline or dysphonic.

## Scale
- GNE ranges 0–1
- Values near 1 → mostly glottal excitation (clean voice)
- Values near 0 → mostly noise (breathy/hoarse voice)

## Clinical notes
- GNE is especially sensitive to breathiness from glottal insufficiency
- More robust than jitter for severely dysphonic voices
- Algorithm: Michaelis et al. (1997), implemented in Praat`,

  avqi_locales: `# Supported locales for Vocametrix pronunciation assessment

## Full support (acoustic model + pronunciation dictionary)
en-US, en-GB, en-AU, en-CA, en-IN
fr-FR, fr-CA, fr-BE
de-DE, de-AT, de-CH
es-ES, es-MX, es-AR, es-CO, es-CL, es-US
it-IT, pt-PT, pt-BR
nl-NL, nl-BE
pl-PL, cs-CZ, sk-SK, hu-HU
ro-RO, hr-HR, sl-SI
sv-SE, nb-NO, da-DK, fi-FI
ru-RU, uk-UA
zh-CN, zh-TW, zh-HK
ja-JP, ko-KR
ar-SA, ar-AE, ar-EG
hi-IN, ta-IN, te-IN
tr-TR, he-IL, id-ID, th-TH, vi-VN
et-EE, lv-LV, lt-LT

## Phoneme detection (dedicated models)
- French (fr): full phoneme inventory
- Estonian (et): full phoneme inventory`,
};

const API_DOCS = `# Vocametrix API — Quick Reference

## Authentication
All requests require: X-API-Key: your-api-key

Get an API key: https://www.vocametrix.com/registration
API calls require purchased API credits. The website subscription and trial do not cover API usage.

## Base URL
https://platform.vocametrix.com

## Rate limits
- 100 requests per 15 minutes per key
- SDK retries 429/5xx automatically (up to 3×, exponential backoff)

## Audio requirements
- Format: WAV (16-bit PCM recommended)
- Sustained vowel: 3+ seconds of /a/ phonation
- Connected speech: 5–30 seconds of read passage
- Sampling rate: 16 kHz or higher

## Upload patterns
1. assignFileId (Praat endpoints): POST /api/assignFileId → fileId → GET ?svFileId=...
2. Blob URL (streaming endpoints): POST /api/get-blob-url → PUT to Azure → POST with blobURL

## Error codes
- 401: Invalid or missing API key
- 403: Insufficient plan permissions
- 422: Invalid parameters (check field names/types)
- 429: Rate limit — retry after header
- 5xx: Server error — retried automatically

## Full reference
https://www.vocametrix.com/api-docs

## OpenAPI 3.1 spec
https://www.vocametrix.com/openapi.json`;

const RECORDING_GUIDE = `# Vocametrix Recording Guide

This guide defines the audio recording types required by Vocametrix voice analysis tools.
Always ensure the user has the correct recording type before calling a tool.

---

## Sustained Vowel (SV)

Say the vowel /a/ continuously at comfortable pitch and volume.
- No pitch slides or glides
- No background noise, coughing, or breathing artefacts
- Minimum duration: 3 seconds
- Required duration: 5+ seconds for AVQI and ABI

Used by: AVQI, ABI, DSI, CPP, HNR, Jitter/Shimmer, Spectral, Formants, GNE, H1-H2,
         Voice Dynamics, eGeMAPS

---

## Connected Speech (CS)

The patient reads the text of their language aloud at a natural pace, exactly as written,
including where it stops. Each text is the one read in the AVQI validation study of that
language, cut to the number of syllables that gives about 3 seconds of voiced speech:
spontaneous or free speech is NOT valid, and neither is another sentence.
Minimum duration: 3 seconds of actual speech.

Used by: AVQI (required), ABI (required)

| Language | Code | Text to read |
|---|---|---|
| English | en | "When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rain…" (first 22 syllables of the Rainbow Passage) |
| French  | fr | "Quand Renée périt, un chat esseulé grogna fort. À cet instant, Vic sortit contempler le jour naissant." |
| Dutch   | nl | "De noordenwind en de zon waren erover aan het redetwisten wie de sterkste was van hen beiden." (not the text of a validation we have verified: no AVQI verdict) |
| Spanish | es | "Hacen más fuerza si crece la asociación. Este bus de aquí para poco en el mes de agosto." |
| German  | de | "Einst stritten sich Nordwind und Sonne, wer von Ihnen beiden wohl der Stärkere wäre, als ein Wanderer …" (first 27 syllables) |
| Italian | it | "Il nuovo libro verde è sulla scatola. L'uomo e la donna mangiano le uova." (first 25 syllables) |

---

## Glissando

Slide continuously from the lowest to the highest comfortable pitch on any vowel, without stopping.
Duration: 5–10 seconds.

Used by: vocal range (ambitus, F0 only)

---

## Sustained /s/ and /z/

Two SEPARATE recordings:
1. Sustained /s/ — voiceless hissing sound (like a snake), 3–5 seconds
2. Sustained /z/ — voiced buzzing sound (like a bee), 3–5 seconds

Used by: S/Z Ratio
`;

export function registerResources(server: McpServer): void {
  // Static API docs resource
  server.resource(
    "api-docs",
    "vocametrix://docs/api",
    { description: "Vocametrix API quick reference: auth, rate limits, audio requirements, error codes" },
    async (uri) => ({
      contents: [{
        uri: uri.href,
        mimeType: "text/plain",
        text: API_DOCS,
      }],
    }),
  );

  // Recording guide resource
  server.resource(
    "recording-guide",
    "vocametrix://recording-guide",
    { description: "Recording protocols for all Vocametrix voice analysis tools: sustained vowel, connected speech (with language-specific sentences), glissando, and S/Z recordings" },
    async (uri) => ({
      contents: [{
        uri: uri.href,
        mimeType: "text/plain",
        text: RECORDING_GUIDE,
      }],
    }),
  );

  // Dynamic thresholds resource
  server.resource(
    "clinical-thresholds",
    new ResourceTemplate("vocametrix://thresholds/{metric}", { list: async () => ({
      resources: Object.keys(THRESHOLDS).map(k => ({
        name: `Thresholds: ${k.toUpperCase()}`,
        uri: `vocametrix://thresholds/${k}`,
        description: `Clinical reference thresholds for ${k.toUpperCase()}`,
        mimeType: "text/plain",
      })),
    }) }),
    { description: "Clinical reference thresholds for Vocametrix voice metrics (AVQI, DSI, CPP, HNR, jitter/shimmer, GNE)" },
    async (uri, { metric }) => {
      const key = Array.isArray(metric) ? metric[0] ?? "" : metric ?? "";
      const text = THRESHOLDS[key] ?? `No threshold data for metric: ${key}\nAvailable: ${Object.keys(THRESHOLDS).join(", ")}`;
      return {
        contents: [{
          uri: uri.href,
          mimeType: "text/plain",
          text,
        }],
      };
    },
  );
}
