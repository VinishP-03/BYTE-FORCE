from flask import Flask, request, jsonify
import fitz  # PyMuPDF
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
import os
import tempfile
from ibm_watson_machine_learning.foundation_models import Model
from ibm_watson_machine_learning.foundation_models.utils.enums import ModelTypes
from ibm_watson_machine_learning.foundation_models.utils import get_model_specs
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

# Load embedding model
print("🔄 Loading embedding model...")
embedder = SentenceTransformer('all-MiniLM-L6-v2')

# FAISS index
embedding_dim = 384  # all-MiniLM-L6-v2 output size
index = faiss.IndexFlatL2(embedding_dim)
doc_chunks = []  # store text chunks for retrieval

# IBM Watsonx setup
IBM_API_KEY = os.getenv("IBM_API_KEY")
IBM_PROJECT_ID = os.getenv("IBM_PROJECT_ID")
IBM_URL = os.getenv("IBM_URL")

if not IBM_API_KEY or not IBM_PROJECT_ID or not IBM_URL:
    raise ValueError("Missing IBM Watsonx environment variables")

model_id = ModelTypes.MIXTRAL_8X7B_INSTRUCT
model = Model(
    model_id=model_id,
    api_key=IBM_API_KEY,
    project_id=IBM_PROJECT_ID,
    url=IBM_URL
)

def chunk_text(text, chunk_size=300):
    words = text.split()
    return [" ".join(words[i:i+chunk_size]) for i in range(0, len(words), chunk_size)]

@app.route('/upload_pdf', methods=['POST'])
def upload_pdf():
    global doc_chunks, index
    file = request.files['pdf']
    tmp_path = tempfile.mktemp(suffix=".pdf")
    file.save(tmp_path)

    # Extract text
    pdf = fitz.open(tmp_path)
    text = ""
    for page in pdf:
        text += page.get_text()

    # Chunk and embed
    chunks = chunk_text(text)
    doc_chunks.extend(chunks)

    embeddings = embedder.encode(chunks)
    if not index.is_trained:
        index = faiss.IndexFlatL2(embedding_dim)
    index.add(np.array(embeddings, dtype='float32'))

    return jsonify({"ok": True, "chunks_added": len(chunks)})

@app.route('/ask', methods=['POST'])
def ask():
    query = request.json.get("question")
    if not query:
        return jsonify({"error": "Missing question"}), 400

    # Get embedding for query
    q_embedding = embedder.encode([query])
    D, I = index.search(np.array(q_embedding, dtype='float32'), k=3)

    # Get top chunks
    retrieved_chunks = [doc_chunks[i] for i in I[0] if i < len(doc_chunks)]
    context = "\n".join(retrieved_chunks)

    # Ask IBM Watsonx
    prompt = f"Answer the question based on the following text:\n\n{context}\n\nQuestion: {query}"
    response = model.generate(prompt=prompt, max_new_tokens=300)

    return jsonify({"answer": response, "sources": retrieved_chunks})

@app.route('/generate_mcq', methods=['POST'])
def generate_mcq():
    topic = request.json.get("topic", "general knowledge")
    prompt = f"Generate 5 multiple choice questions about {topic}, each with 4 options and the correct answer labeled."

    response = model.generate(prompt=prompt, max_new_tokens=300)
    return jsonify({"mcqs": response})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
