# Feelytics

**Feelytics** — aplikacja webowa do analizy emocji w tekście. Napisz, jak się czujesz, a aplikacja wyświetli wykryty emocje i poda spersonalizowaną poradę.

## Cechy

- 🎨 **Wizualna analiza emocji** — interaktywne wizualizacje oparte na wykrytych emocjach
- 🤖 **Dwie metody analizy**:
  - HuggingFace (emotion-english-distilroberta-base) — wymagany token
  - Google Gemini API — opcjonalnie do generowania porad
- 💬 **Fallback offline** — jeśli nie masz Gemini API key, aplikacja poda ogólne porady
- 📱 **Responsywny design** — działa na urządzeniach mobilnych

## Wymagania

### Obowiązkowe
- **HuggingFace API token** — [utwórz tutaj](https://huggingface.co/settings/tokens)
  - Token do modelu: `j-hartmann/emotion-english-distilroberta-base`

### Opcjonalne
- **Google Gemini API key** — [utwórz tutaj](https://aistudio.google.com/app/apikeys)
  - Pozwala na generowanie spersonalizowanych porad za pomocą AI

## Instalacja i uruchomienie

```bash
# 1. Sklonuj lub pobierz projekt
git clone <repo-url>
cd feelytics

# 2. Zainstaluj zależności
npm install

# 3. Uruchom serwer
npm start
```

Aplikacja będzie dostępna pod adresem `http://localhost:3000`

## Użycie

1. **Wpisz tekst** — opisz, jak się czujesz w lewym panelu
2. **Wpisz tokeny** (w lewym panelu):
   - HuggingFace token (wymagany) — tutaj pojawia się błąd bez niego
   - Gemini API key (opcjonalnie) — dla lepszych porad
3. **Kliknij "Analyze"** — aplikacja wyśle tekst do analizy
4. **Zobacz wyniki**:
   - Panel emocji — procentowe wykrycie każdej emocji
   - Wizualizacja — interaktywny blob animowany na tle
   - Porada — spersonalizowana rada AI lub fallback

## Struktura projektu

```
feelytics/
├── index.html          # Główny plik HTML + CSS + JS
├── api/
│   └── emotions.js     # Endpoint do analizy emocji
├── vercel.json         # Konfiguracja Vercel (deployment)
└── README.md           # Ten plik
```

## API

### POST `/api/emotions`

Analizuje emocje w tekście.

**Request:**
```json
{
  "text": "I'm feeling great today!",
  "token": "hf_..."
}
```

**Response:**
```json
[
  {
    "label": "joy",
    "score": 0.95
  },
  {
    "label": "sadness",
    "score": 0.02
  },
  ...
]
```

## Deployment

Projekt jest skonfigurowany do deploymentu na **Vercel**:

```bash
vercel deploy
```

## Tech Stack

- **Frontend**: HTML5, CSS3, Canvas API (animacje)
- **Emotion Detection**: HuggingFace Transformers API
- **AI Advice**: Google Gemini API (streaming)
- **Backend**: Node.js / Serverless functions
- **Deployment**: Vercel

## Licencja

Student project — do użytku edukacyjnego

## Autorzy

Maciej Mróz

---

**Oryginalne modele:**
- Emotion detection: [j-hartmann/emotion-english-distilroberta-base](https://huggingface.co/j-hartmann/emotion-english-distilroberta-base)
- Gemini API: [Google AI Studio](https://aistudio.google.com/)
