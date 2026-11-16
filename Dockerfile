FROM python:3.11-slim

# Prevent Python from writing .pyc files and buffer stdout/stderr
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8000 \
    HF_HUB_DISABLE_SYMLINKS_WARNING=1

WORKDIR /app

# 1. Install system audio and build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ffmpeg \
    libsndfile1 \
    espeak-ng \
    curl \
    && rm -rf /var/lib/apt/lists/*

# 2. Install PyTorch CPU-only first (saves ~2-3GB image size compared to CUDA torch)
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

# 3. Install remaining Python dependencies
COPY requirements.txt .
RUN grep -v "^torch" requirements.txt > reqs_no_torch.txt && \
    pip install --no-cache-dir -r reqs_no_torch.txt

# 4. PRE-DOWNLOAD MODEL WEIGHTS during build
# Bakes the 1.26GB model into the image so Cloud Run boots in seconds
RUN python -c "\
from transformers import Wav2Vec2PhonemeCTCTokenizer, Wav2Vec2FeatureExtractor, Wav2Vec2ForCTC; \
m = 'facebook/wav2vec2-lv-60-espeak-cv-ft'; \
Wav2Vec2PhonemeCTCTokenizer.from_pretrained(m, do_phonemize=False); \
Wav2Vec2FeatureExtractor.from_pretrained(m); \
Wav2Vec2ForCTC.from_pretrained(m); \
print('Model pre-downloaded successfully.')"

# 5. Copy application source code
COPY . .

# 6. Expose the port Cloud Run injects
EXPOSE 8000

# 7. Start Uvicorn
CMD exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --workers 1
