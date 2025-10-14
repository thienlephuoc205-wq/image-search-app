# Image Search App Utilities

This repository now includes a CLI helper that automates high-quality Vietnamese to English translations using the `https://gpt1.shupremium.com/v1` API endpoint.

## Translator CLI

The `translator.js` script accepts a Vietnamese source file, splits the content into manageable sections (while keeping headings, paragraphs, and formatting intact), and sends each section to the translation API. The combined output matches the requested JSON structure so it can be consumed downstream without manual post-processing.

### Prerequisites

- Node.js 18 or newer (for native `fetch` support).
- A valid API key with access to the `4o` model (set via environment variable or CLI flag).

### Usage

```bash
node translator.js --input path/to/source.txt \
  --output translated.json \
  --api-key "$TRANSLATION_KEY" \
  --max-chars 750
```

If you prefer environment variables:

```bash
export TRANSLATION_API_KEY="sk-..."
export TRANSLATION_BASE_URL="https://gpt1.shupremium.com/v1"
export TRANSLATION_MODEL="4o"

node translator.js --input path/to/source.txt --output translated.json
```

Run `node translator.js --help` to see all supported flags.

### Output Format

Each entry in the JSON output contains:

- `original_section`: The Vietnamese source snippet (already chunked and formatted).
- `translated_section`: The corresponding English translation from the API.
- `order`: 1-based string index indicating the original sequence.

### Error Handling

The script validates the presence of the input file and API credentials before making any requests. If the API returns an error, the response body is surfaced to help with troubleshooting (for example, expired credentials or rate limits).

### Customisation Tips

- Use `--system-prompt` to fine-tune the translator’s persona.
- Adjust `--max-chars` when working with unusually long sections.
- `--temperature` lets you control output creativity (defaults to `0` for deterministic translations).

## Existing Front-End

The original image search interface remains unchanged. You can still open `index.html` in a browser to use the Google Custom Search-powered workflow for finding and downloading images.
