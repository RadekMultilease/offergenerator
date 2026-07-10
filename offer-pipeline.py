import sys
import os
import json
import subprocess
import tempfile
import traceback

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PARSERS_DIR = os.path.join(SCRIPT_DIR, "parsery")

if PARSERS_DIR not in sys.path:
    sys.path.insert(0, PARSERS_DIR)

from detect import extract_pdf_blocks, detect_leasing_institution
from alior import parse_alior_offer

# Tutaj potem dopinasz kolejne parsery:
# from parse_peac import parse_peac_offer
# from parse_pekao import parse_pekao_offer
from bnp import parse_bnp_offer
from erste import parse_erste_offer
from nest import parse_nest_offer
from peac import parse_peac_offer
from pekao import parse_pekao_offer


# ====================================================================
# SWITCH / MAPA PARSERÓW
# ====================================================================

PARSERS = {
    "Alior": parse_alior_offer,
    "Nest": parse_nest_offer,
    # Docelowo:
    "PEAC": parse_peac_offer,
    "BNP Paribas": parse_bnp_offer,
    "PEKAO": parse_pekao_offer,
    # "Vehis": parse_vehis_offer,
    # "Millennium": parse_millennium_offer,
    "Erste": parse_erste_offer,
}


# ====================================================================
# HELPERS
# ====================================================================

def write_json_to_temp(data):
    json_path = os.path.join(
        tempfile.gettempdir(),
        "multilease_offer_input.json"
    )

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    return json_path


def run_offer_js(json_path, script_dir):
    oferta_js_path = os.path.join(script_dir, "oferta.js")

    if not os.path.exists(oferta_js_path):
        raise FileNotFoundError(f"Nie znaleziono oferta.js: {oferta_js_path}")

    result = subprocess.run(
        ["node", oferta_js_path, json_path],
        cwd=script_dir
    )

    if result.returncode != 0:
        raise RuntimeError(f"oferta.js zakończył się błędem. Kod: {result.returncode}")


def detect_institution(pdf_path):
    blocks, full_text = extract_pdf_blocks(pdf_path)
    detection = detect_leasing_institution(full_text)

    if not detection.get("detected"):
        raise RuntimeError("Nie rozpoznano leasingodawcy.")

    institution = detection.get("institution")

    if not institution:
        raise RuntimeError("Detect zwrócił pustą nazwę instytucji.")

    return institution, detection


def parse_offer(pdf_path, institution):
    parser = PARSERS.get(institution)

    if parser is None:
        available = ", ".join(PARSERS.keys())
        raise RuntimeError(
            f"Brak parsera dla instytucji: {institution}. "
            f"Dostępne parsery: {available}"
        )

    offer_data = parser(pdf_path)

    if not isinstance(offer_data, dict):
        raise RuntimeError(
            f"Parser dla {institution} nie zwrócił słownika/dict."
        )

    if offer_data.get("error"):
        raise RuntimeError(
            f"Parser dla {institution} zwrócił błąd: {offer_data.get('message')}"
        )

    return offer_data


# ====================================================================
# MAIN PIPELINE
# ====================================================================

def process_pdf(pdf_path):
    if not pdf_path:
        raise ValueError("Nie podano ścieżki PDF.")

    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"Plik PDF nie istnieje: {pdf_path}")

    script_dir = os.path.dirname(os.path.abspath(__file__))

    print("[1/4] Detect leasingodawcy...")
    institution, detection = detect_institution(pdf_path)

    print(f"[INFO] Rozpoznano: {institution}")
    print(f"[INFO] Confidence: {detection.get('confidence')}")

    print("[2/4] Uruchamianie parsera...")
    offer_data = parse_offer(pdf_path, institution)

    print("[3/4] Zapis JSON...")
    json_path = write_json_to_temp(offer_data)
    print(f"[INFO] JSON: {json_path}")

    print("[4/4] Generowanie PDF przez oferta.js...")
    run_offer_js(json_path, script_dir)

    print("")
    print("[SUKCES] Oferta wygenerowana.")


def main():
    if len(sys.argv) < 2:
        print("Usage: python run_offer_pipeline.py input.pdf", file=sys.stderr)
        sys.exit(1)

    pdf_path = sys.argv[1]

    try:
        process_pdf(pdf_path)
    except Exception as e:
        print("")
        print("[BLAD]")
        print(str(e))
        print("")
        print("Szczegóły techniczne:")
        print(traceback.format_exc())
        sys.exit(1)


if __name__ == "__main__":
    main()