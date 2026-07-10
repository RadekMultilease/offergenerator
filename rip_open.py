import sys
import fitz 
import os

def debug_pdf_structure_to_file(pdf_path):
    """
    Otwiera PDF, wypisuje każdy blok tekstu z jego indeksem, 
    współrzędnymi (X, Y) i tekstem, a następnie zapisuje wynik do pliku TXT.
    """
    
    if not pdf_path:
        return "Error: PDF path must be provided."

    try:
        doc = fitz.open(pdf_path)
    except Exception as e:
        return f"Error opening PDF file: {pdf_path}. Details: {e}"

    # Przygotowanie nazwy pliku wyjściowego
    base, ext = os.path.splitext(pdf_path)
    output_file_path = base + "_structure.txt"
    
    output_lines = []
    output_lines.append("--- Rozpoczęcie Analizy Struktury PDF (Indeksy i Współrzędne) ---")
    output_lines.append(f"Analizowany plik: {os.path.basename(pdf_path)}")
    
    # 1. Iteracja przez strony
    for page_num in range(len(doc)):
        page = doc[page_num]
        
        # Ekstrakcja tekstu w formacie "blocks"
        blocks = page.get_text("blocks") 
        
        output_lines.append(f"\n==================== Strona {page_num + 1} / {len(doc)} ====================")
        
        # 2. Iteracja przez bloki tekstu
        for block_index, block in enumerate(blocks):
            # block[4] to rzeczywisty tekst
            
            # Wyczyść i skróć tekst, zastępując znaki nowej linii spacjami
            text_string = block[4].strip().replace('\n', ' ') 
            
            if text_string:
                # Formatowanie: Indeks, Pocz. Y, Pocz. X, Tekst
                # Użycie formatowania :03d i :.2f ułatwia wizualne wyrównanie
                line = f"[IDX: {block_index:03d} | Y:{block[1]:.2f} | X:{block[0]:.2f}] {text_string}"
                output_lines.append(line)

    output_lines.append("\n--- Koniec Analizy: Zapisz stałe współrzędne i indeksy ---")
    doc.close()
    
    # 3. Zapis do pliku tekstowego
    try:
        with open(output_file_path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(output_lines))
        return f"Analiza struktury zakończona. Wynik zapisano w pliku:\n{output_file_path}"
    except Exception as e:
        return f"Błąd zapisu pliku: {e}"


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage Error: This script requires a PDF path as an argument.")
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    result = debug_pdf_structure_to_file(pdf_path)
    print(result)

    # Używamy os.system('pause') w Windows, aby zatrzymać konsolę
    if sys.platform == 'win32':
        os.system('pause')