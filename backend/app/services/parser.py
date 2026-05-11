try:
    import fitz  # PyMuPDF
    import docx
    IMPORTS_SUCCESS = True
except ImportError as e:
    print(f"Missing dependency in parser.py: {e}")
    IMPORTS_SUCCESS = False

def extract_pdf_text(file_path: str) -> str:
    if not IMPORTS_SUCCESS:
        return "Missing PyMuPDF dependency. Please install pymupdf."
    try:
        doc = fitz.open(file_path)
        text = ""
        for page in doc:
            text += page.get_text()
        return text
    except Exception as e:
        print(f"Error reading PDF: {e}")
        # fallback to PyPDF2 if pymupdf fails
        from app.utils.pdf_parser import extract_text_from_pdf
        return extract_text_from_pdf(file_path)

def extract_docx_text(file_path: str) -> str:
    if not IMPORTS_SUCCESS:
        return "Missing python-docx dependency."
    try:
        doc = docx.Document(file_path)
        return "\n".join([para.text for para in doc.paragraphs])
    except Exception as e:
        print(f"Error reading DOCX: {e}")
        return ""

def extract_text(file_path: str) -> str:
    if file_path.lower().endswith('.pdf'):
        return extract_pdf_text(file_path)
    elif file_path.lower().endswith('.docx'):
        return extract_docx_text(file_path)
    else:
        return ""
