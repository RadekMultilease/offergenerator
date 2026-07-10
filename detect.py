import sys
import fitz
import os
import re
import unicodedata


LEASING_INSTITUTIONS = [
    {
        "name": "Alior",
        "patterns": [
            r"\balior\b",
            r"\balior\s+leasing\b",
        ],
    },
    {
        "name": "BNP Paribas",
        "patterns": [
            r"\bbnp\s+paribas\b",
            r"\bbnp\b",
        ],
    },
    {
        "name": "PEKAO",
        "patterns": [
            r"\bpekao\b",
            r"\bpekao\s+leasing\b",
        ],
    },
    {
        "name": "Vehis",
        "patterns": [
            r"\bvehis\b",
        ],
    },
    {
        "name": "PEAC",
        "patterns": [
            r"\bpeac\b",
            r"\bpeac\s+finance\b",
            r"\bpeac\s+leasing\b",
        ],
    },
    {
        "name": "Millennium",
        "patterns": [
            r"\bmillennium\b",
            r"\bmillennium\s+leasing\b",
        ],
    },
    {
        "name": "EFL Credit Agricole",
        "patterns": [
            r"\befl\b",
            r"\befl\s+finance\b",
            r"\befl\s+leasing\b",
            r"\bcredit\s+agricole\b",
            r"\bcreditagricole\b",
        ],
    },
    {
        "name": "Velo",
        "patterns": [
            r"\bvelo\b",
            r"\bvelo\s+leasing\b",
            r"\bvelobank\b",
            r"\bveloleasing\b",
        ],
    },
    {
        "name": "Erste",
        "patterns": [
            r"\berste\b",
            r"\berste\s+leasing\b",
        ],
    },
    {
        "name": "Nest",
        "patterns": [
            r"\bnest\b",
            r"\bnest\s+leasing\b",
            r"\bnest\s+bank\b",
        ],
    },
]


def normalize_text(text):
    """
    Normalizes text for safer matching:
    - lowercases text,
    - removes accents,
    - normalizes whitespace.
    """
    if not text:
        return ""

    text = text.lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(char for char in text if not unicodedata.combining(char))
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def extract_pdf_blocks(pdf_path):
    """
    Extracts text blocks from a PDF and returns:
    - list of structured block dictionaries,
    - full text joined from all blocks.
    """
    if not pdf_path:
        raise ValueError("PDF path must be provided.")

    doc = fitz.open(pdf_path)

    all_blocks = []
    full_text_parts = []

    for page_num in range(len(doc)):
        page = doc[page_num]
        blocks = page.get_text("blocks")

        for block_index, block in enumerate(blocks):
            text = block[4].strip()

            if not text:
                continue

            normalized_block = {
                "page": page_num + 1,
                "index": block_index,
                "x0": block[0],
                "y0": block[1],
                "x1": block[2],
                "y1": block[3],
                "text": text,
            }

            all_blocks.append(normalized_block)
            full_text_parts.append(text)

    doc.close()

    full_text = "\n".join(full_text_parts)

    return all_blocks, full_text


def detect_leasing_institution(full_text):
    """
    Detects leasing institution based on the full extracted PDF text.
    Returns detection result with confidence information.
    """
    normalized = normalize_text(full_text)

    results = []

    for institution in LEASING_INSTITUTIONS:
        match_count = 0
        matched_patterns = []

        for pattern in institution["patterns"]:
            matches = re.findall(pattern, normalized, flags=re.IGNORECASE)

            if matches:
                match_count += len(matches)
                matched_patterns.append(pattern)

        if match_count > 0:
            results.append(
                {
                    "name": institution["name"],
                    "match_count": match_count,
                    "matched_patterns": matched_patterns,
                }
            )

    results.sort(key=lambda item: item["match_count"], reverse=True)

    if not results:
        return {
            "detected": False,
            "institution": None,
            "confidence": 0,
            "matches": [],
            "message": "No known leasing institution detected.",
        }

    best = results[0]

    if len(results) == 1:
        confidence = 1.0
    else:
        second = results[1]
        confidence = best["match_count"] / max(best["match_count"] + second["match_count"], 1)

    return {
        "detected": True,
        "institution": best["name"],
        "confidence": round(confidence, 2),
        "matches": results,
        "message": f"Detected leasing institution: {best['name']}",
    }


def debug_pdf_structure_to_file(pdf_path):
    """
    Opens a PDF, prints every text block with index, coordinates and text,
    then saves the result to a TXT file.
    Also detects the leasing institution based on the full PDF text.
    """
    if not pdf_path:
        return "Error: PDF path must be provided."

    try:
        blocks, full_text = extract_pdf_blocks(pdf_path)
    except Exception as e:
        return f"Error opening PDF file: {pdf_path}. Details: {e}"

    detection = detect_leasing_institution(full_text)

    base, ext = os.path.splitext(pdf_path)
    output_file_path = base + "_structure.txt"

    output_lines = []

    output_lines.append("--- PDF STRUCTURE ANALYSIS START ---")
    output_lines.append(f"Analyzed file: {os.path.basename(pdf_path)}")

    output_lines.append("")
    output_lines.append("--- LEASING INSTITUTION DETECTION ---")
    output_lines.append(f"Detected: {detection['detected']}")
    output_lines.append(f"Institution: {detection['institution']}")
    output_lines.append(f"Confidence: {detection['confidence']}")
    output_lines.append(f"Message: {detection['message']}")

    if detection["matches"]:
        output_lines.append("")
        output_lines.append("All matches:")

        for match in detection["matches"]:
            output_lines.append(
                f"- {match['name']} | matches: {match['match_count']} | patterns: {', '.join(match['matched_patterns'])}"
            )

    output_lines.append("")
    output_lines.append("--- PDF BLOCKS ---")

    current_page = None

    for block in blocks:
        if block["page"] != current_page:
            current_page = block["page"]
            output_lines.append("")
            output_lines.append(f"==================== Page {current_page} ====================")

        text_string = block["text"].strip().replace("\n", " ")

        line = (
            f"[IDX: {block['index']:03d} | "
            f"Y:{block['y0']:.2f} | "
            f"X:{block['x0']:.2f}] "
            f"{text_string}"
        )

        output_lines.append(line)

    output_lines.append("")
    output_lines.append("--- PDF STRUCTURE ANALYSIS END ---")

    try:
        with open(output_file_path, "w", encoding="utf-8") as f:
            f.write("\n".join(output_lines))

        return (
            f"PDF structure analysis completed.\n"
            f"Detected institution: {detection['institution']}\n"
            f"Confidence: {detection['confidence']}\n"
            f"Result saved to:\n{output_file_path}"
        )
    except Exception as e:
        return f"Error writing output file: {e}"


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage Error: This script requires a PDF path as an argument.")
        sys.exit(1)

    pdf_path = sys.argv[1]

    result = debug_pdf_structure_to_file(pdf_path)
    print(result)

    if sys.platform == "win32":
        os.system("pause")